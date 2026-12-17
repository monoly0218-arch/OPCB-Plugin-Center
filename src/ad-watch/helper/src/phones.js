const fs = require("node:fs");
const bark = require("./bark");
const messages = require("./messages");
const { channelUrl } = require("./destination");

const slots = ["slot-1", "slot-2", "slot-3"];
const label = row => "收件人 " + (slots.indexOf(row.id) + 1);
const cleanName = text => typeof text === "string" ? text.trim().slice(0, 24) : "";
function defaults(id) {
  return { id, name: "", key: "", enabled: false, repeat: true, health: true,
    destination: "", destinationName: "", opcbIcon: true,
    format: id === slots[1] ? "detail" : "brief", template: messages.initial };
}

// Keep phone keys out of the public config, renderer, logs and package.

class Phones {
  constructor(file, storage) {
    this.file = file;
    this.storage = storage;
    this.rows = slots.map(defaults);
    let saved;
    try {
      saved = fs.existsSync(file) ? JSON.parse(storage.decryptString(fs.readFileSync(file))) : {};
      if (saved.rows !== undefined) {
        const keys = new Set();
        if (!Array.isArray(saved.rows) || saved.rows.length !== slots.length ||
            new Set(saved.rows.map(row => row.id)).size !== slots.length) throw Error("invalid recipients");
        // rc.1 wrote exactly three rows in fixed order. Keep each device with its
        // original options, without promoting a legacy identifier to a name.
        const legacy = !saved.version && saved.rows.every(row =>
          typeof row.id === "string" && /^[a-z]+$/.test(row.id) && row.name === undefined);
        const rows = this.rows.map((d, index) => {
          const p = legacy ? saved.rows[index] : saved.rows.find(row => row.id === d.id);
          if (!p || typeof p.template !== "string" || messages.validate(p) ||
              [p.enabled, p.repeat, p.health].some(v => typeof v !== "boolean") ||
              ((p.key || p.enabled) && (!bark.key(p.key) || bark.key(p.key) !== p.key || keys.has(p.key)))) {
            throw Error("invalid phone settings");
          }
          if (p.key) keys.add(p.key);
          const destination = channelUrl(p.destination);
          return { ...p, id: d.id, name: cleanName(p.name), destination, opcbIcon: p.opcbIcon !== false,
            destinationName: destination && typeof p.destinationName === "string" ? p.destinationName.slice(0, 50) : "" };
        });
        this.rows = rows;
      }
    } catch {
      this.error = "手机设置读取失败，已暂停手机推送。原文件已保留，电脑仍会提醒。";
      return;
    }
  }
  view() {
    return { error: this.error, rows: this.rows.map(({ id, name, key, enabled, repeat, health, format, template, destination, destinationName, opcbIcon }) =>
      ({ id, name, bound: !!key, enabled, repeat, health, format, template, destination, destinationName, opcbIcon })) };
  }
  save(x) {
    if (this.error) return { ok: false, msg: this.error };
    let { rows } = this;
    {
      const current = rows.find(p => p.id === x.id);
      if (!current) return { ok: false, msg: "请选择接收人" };
      const p = { ...current };
      if (x.name !== undefined) {
        if (typeof x.name !== "string" || x.name.trim().length > 24 || /[\x00-\x1f\x7f]/.test(x.name))
          return { ok: false, msg: "姓名最多 24 个字符，请勿换行" };
        p.name = cleanName(x.name);
      }
      for (const k of ["enabled", "repeat", "health", "opcbIcon"]) if (typeof x[k] === "boolean") p[k] = x[k];
      if (x.destination !== undefined) {
        const url = channelUrl(x.destination);
        if (!url && x.destination !== "") return { ok: false, msg: "请粘贴 OPCB Work 的会话链接或消息链接" };
        if (url !== p.destination) p.destinationName = "";
        p.destination = url;
        if (url && typeof x.destinationName === "string") p.destinationName = x.destinationName.trim().slice(0, 50);
      }
      if (x.format) p.format = x.format;
      if (typeof x.template === "string") p.template = x.template.trim();
      const msg = messages.validate(p);
      if (msg) return { ok: false, msg };
      if (x.link?.trim()) {
        p.key = bark.key(x.link);
        if (!p.key) return { ok: false, msg: "请检查 Bark 设备 Key 或链接" };
      }
      if (p.enabled && !p.key) return { ok: false, msg: "请先绑定这位接收人的 Bark 设备" };
      if (p.key) {
        const other = rows.find(q => q.id !== p.id && q.key === p.key);
        if (other) return { ok: false, msg: "这台设备已绑定给" + (other.name || label(other)) };
      }
      rows = rows.map(q => q.id === p.id ? p : q);
    }
    const tmp = this.file + ".tmp";
    try {
      if (!this.storage.isEncryptionAvailable()) return { ok: false, msg: "钥匙串不可用，未保存" };
      fs.writeFileSync(tmp, this.storage.encryptString(JSON.stringify({ version: 2, rows })), { mode: 0o600 });
      fs.renameSync(tmp, this.file);
    } catch { return { ok: false, msg: "本机保存失败，请检查文件权限" }; }
    this.rows = rows;
    return { ok: true, msg: "已保存", phones: this.view() };
  }
  async send({ alert, repeat, health, testId }, deliver = bark.push) {
    const targets = this.rows.filter(p => p.enabled && p.key && (!repeat || p.repeat)
      && (!health || p.health) && (!testId || p.id === testId));
    return Promise.all(targets.map(async p => {
      const title = testId ? "投放监控 · 测试（模拟数据）" : health ? health.title :
        repeat ? "投放红线 · 还没处理" : "投放红线";
      const body = health ? health.body : messages.formatAlert(p, testId ? messages.sample : alert);
      const result = await deliver(p.key, { title, body, loud: !!(repeat || health),
        destination: p.destination, opcbIcon: p.opcbIcon });
      return { name: label(p), ...result };
    }));
  }
}
module.exports = { Phones };
