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
