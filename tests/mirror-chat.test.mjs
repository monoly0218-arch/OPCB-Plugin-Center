import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarFor, mirrorChannels, parseMessage } from "../plugins/opcb.mirror-chat/0.1.0-rc.1/plugin.js";

const row = {
  id: "example",
  createdAt: Date.UTC(2026, 11, 9) / 1000,
  content: "林语🏃🏽（08:25）：第一行\n第二行（引用）",
  attachments: [],
};

test("extracts the mirror sender, original time and multiline body", () => {
  assert.deepEqual(parseMessage({ ...row, delivery: "seen" }), {
    id: "example", sender: "林语🏃🏽", time: "08:25", day: "2026年12月9日",
    body: "第一行\n第二行（引用）", isSystem: false, placeholder: undefined, attachments: [],
  });
  assert.equal(parseMessage({ ...row, content: "版本说明（24:00）：普通文本" }), null);
  assert.equal(parseMessage({ ...row, threadRootId: "reply" }), null);
  assert.equal(parseMessage({ ...row, agentEnvelope: true }), null);
  assert.equal(parseMessage({ ...row, delivery: "sending" }), null);
  assert.equal(avatarFor("周宁").letter, "周");
});

test("preserves system messages and unmirrored media state", () => {
  const placeholder = parseMessage({ ...row, content: "陈原（10:29）：[图片·同步中…]" });
  assert.deepEqual(placeholder.placeholder, { type: "图片", status: "同步中…" });
  const file = { url: "https://example.test/media/image.png", kind: "image" };
  const uploaded = parseMessage({ ...row, content: "陈原（10:29）：[图片]", attachments: [file] });
  assert.equal(uploaded.body, "");
  assert.equal(uploaded.attachments[0], file);
  assert.equal(parseMessage({ ...row, content: "ℹ️ [系统] 入群" }).body, "入群");
  assert.equal(parseMessage({ ...row, content: "?（10:29）：[卡片] 小周拍了拍小林" }).isSystem, true);
  assert.equal(parseMessage({ ...row, content: "?（10:29）：普通消息" }).sender, "未知发言人");
});

test("admits only joined mirrors from the live community", () => {
  const viewer = "viewer";
  const connection = { status: "ready", session: { viewer, channels: {
    revoked: (id) => id === "revoked",
  } } };
  const base = { name: "OPCB·群镜像·样例", channelType: "stream", members: [viewer] };
  const channels = [
    { ...base, id: "admitted" },
    { ...base, id: "other", name: "普通频道" },
    { ...base, id: "stale", metadataCached: true },
    { ...base, id: "revoked" },
    { ...base, id: "unjoined", viewerMembership: { pubkey: viewer, joined: false } },
    { ...base, id: "guest", members: [] },
  ];
  assert.deepEqual(mirrorChannels(connection, channels).map(({ id }) => id), ["admitted"]);
  assert.deepEqual(mirrorChannels({ ...connection, cached: true }, channels), []);
});

test("uses the shared 3dicons asset without requesting an image at runtime", async () => {
  const { readFile } = await import("node:fs/promises");
  const plugin = new URL("../plugins/opcb.mirror-chat/0.1.0-rc.1/", import.meta.url);
  const [icon, shared, code] = await Promise.all([
    readFile(new URL("icon.png", plugin)),
    readFile(new URL("../src/identity-icons/assets/chat-text.png", import.meta.url)),
    readFile(new URL("plugin.js", plugin), "utf8"),
  ]);
  assert.deepEqual(icon, shared);
  assert.ok(code.includes("data:image/png;base64," + shared.toString("base64")));
});

test("the two-pane release reads authorized groups and DMs, including mirror titles", async () => {
  const { conversationTitle, isMirror, nativeMessage, readableConversations, timeDividers } =
    await import("../plugins/opcb.mirror-chat/0.1.0-rc.2/plugin.js");
  const viewer = "self";
  const group = { id: "mirror", name: "OPCB·群镜像·样例", channelType: "stream",
    description: "镜像微信群「产品交付协作群」", viewerMembership: { pubkey: viewer, joined: true } };
  const dm = { id: "dm", name: "私信", participants: ["other"], channelType: "dm", hidden: true,
    viewerMembership: { pubkey: viewer, joined: true } };
  const privateMirror = { ...group, id: "pm", name: "OPCB·私信镜像·测试", description: "镜像微信私信「张三」" };
  const connection = { status: "ready", session: { viewer, channels: { revoked: (id) => id === "revoked" } } };
  const profiles = new Map([["other", { name: "周宁" }]]);
  assert.equal(conversationTitle(group, profiles), "产品交付协作群");
  assert.equal(conversationTitle(privateMirror, profiles), "张三");
  assert.equal(conversationTitle(dm, profiles), "周宁");
  assert.equal(isMirror(dm), false);
  assert.equal(isMirror(privateMirror), true);
  assert.deepEqual(readableConversations(connection, [
    group, dm, privateMirror,
    { ...group, id: "archive", archived: true },
    { ...dm, id: "revoked" },
    { ...dm, id: "otherdm", viewerMembership: { pubkey: viewer, joined: false }, members: [viewer] },
  ]).map(({ id }) => id), ["mirror", "dm", "pm"]);
  assert.deepEqual(readableConversations({ ...connection, cached: true }, [group]), []);
  assert.deepEqual(readableConversations({ status: "ready", session: { channels: {} } }, [group]), []);
  const mine = nativeMessage({ ...row, authorId: viewer, content: "我的发言", delivery: "accepted" }, viewer, profiles);
  const fromPeer = nativeMessage({ ...row, authorId: "other", content: "来自私信" }, viewer, profiles);
  assert.equal(mine.own, true);
  assert.equal(fromPeer.sender, "周宁");
  assert.equal(fromPeer.authorId, "other");
  assert.equal(fromPeer.own, false);
  assert.deepEqual(timeDividers([
    { day: "今天", time: "10:00" }, { day: "今天", time: "10:03" },
    { day: "今天", time: "10:05" }, { day: "明天", time: "00:00" },
  ]), ["今天  10:00", "", "10:05", "明天  00:00"]);
});

test("mirror profiles preserve aliases and only recognize an unambiguous complete mention", async () => {
  const { parseDirectory, mentionsMember, parseMessage: parseCurrent } =
    await import("../plugins/opcb.mirror-chat/0.1.0-rc.3/plugin.js");
  const data = {
    version: 1, title: "演示群", publisher: "a".repeat(64),
    members: [
      { id: "1".repeat(32), name: "林语", aliases: ["小林", "组长"], avatar: "data:image/jpeg;base64,abcd" },
      { id: "2".repeat(32), name: "陈原", aliases: ["组长"], avatar: "https://example.test/avatar.jpg" },
    ],
  };
  const directory = parseDirectory("\n```opcb-mirror-directory\n" + JSON.stringify(data) + "\n```\n");
  const bound = directory.byName.get("小林");
  assert.equal(bound.avatar, data.members[0].avatar);
  assert.equal(directory.byName.get("陈原").avatar, undefined);
  assert.equal(directory.byName.get("组长"), null);
  const message = (sender, body) => parseCurrent({ ...row, content: `${sender}（08:25）：${body}` });
  assert(mentionsMember(message("陈原", "@小林\u2005请看"), directory, bound));
  assert(mentionsMember(message("陈原", "辛苦 ＠林语。"), directory, bound));
  for (const body of ["@林语文 请看", "x@林语.test", "@组长 请看", "[卡片] @小林 请看", "> @小林 请看"]) {
    assert(!mentionsMember(message("陈原", body), directory, bound), body);
  }
  assert(!mentionsMember(message("小林", "@林语 请看"), directory, bound));
});

test("selects only the two requested joined mirrors and prefers an explicit source title", async () => {
  const { readableConversations } = await import("../plugins/opcb.mirror-chat/0.1.0-rc.4/plugin.js");
  const viewer = "viewer";
  const templateTitle = "1:1 镜像微信群「OPCB （视频模板上线100条」的消息";
  const connection = { status: "ready", session: { viewer, channels: {
    revoked: (id) => id === "revoked",
  } } };
  const base = { channelType: "stream", visibility: "private", viewerMembership: { pubkey: viewer, joined: true } };
  const template = { ...base, id: "template", name: "OPCB·群镜像·CC", description: templateTitle };
  const service = { ...base, id: "service", name: "OPCB·服务群镜像·CC" };
  const channels = [
    { ...template, id: "legacy", description: "" },
    { ...template, id: "other", description: "镜像微信群「其他工作群」" },
    { ...template, id: "dm", channelType: "dm" },
    { ...service, id: "public", visibility: "open" },
    { ...service, id: "revoked", description: "镜像微信群「OPCB服务群」" },
    { ...service, id: "stale", metadataCached: true },
    { ...base, id: "lookalike", name: "OPCB服务群讨论" },
    service, template,
  ];
  const ids = (scope, list) => readableConversations(scope, list).map(({ id }) => id);
  assert.deepEqual(ids(connection, channels), ["template", "service"]);
  assert.deepEqual(ids(connection, [template, {
    ...service, members: [viewer], viewerMembership: { pubkey: viewer, joined: false },
  }]), ["template"]);
  assert.deepEqual(ids({ ...connection, cached: true }, channels), []);
});

test("opens mirror chat in the host's bounded workspace instead of a scrolling document", async () => {
  const { apply } = await import("../plugins/opcb.mirror-chat/0.1.0-rc.5/plugin.js");
  const pages = [];
  apply({
    react: {},
    notifications: { register: () => ({}) },
    pages: { register: (page) => pages.push(page) },
    effect() {},
  });
  assert.deepEqual(pages.map(({ id, layout }) => ({ id, layout })), [
    { id: "main", layout: "workspace" },
  ]);
});
