const { channelUrl } = require("./destination");
const iconUrl = "https://work.paolab.cn/assets/opcbwork-logo.png";
const key = link => { const m = String(link || "").trim().match(/^(?:https:\/\/api\.day\.app\/)?([A-Za-z0-9_-]{10,64})(?:[\/?].*)?$/); return m ? m[1] : null; };
async function push(link, { title, body, loud, destination, opcbIcon }) {
  const url = channelUrl(destination);
  const device_key = key(link); if (!device_key) return { ok: false, msg: "没填 Bark 链接" };
  try {
    const r = await fetch("https://api.day.app/push", { method: "POST", redirect: "error", headers: { "content-type": "application/json; charset=utf-8" }, signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ device_key, title, body, group: "投放监控", ttl: 600,
        ...(url ? { url } : {}), ...(opcbIcon ? { icon: iconUrl } : {}),
        level: loud ? "critical" : "timeSensitive", ...(loud ? { call: "1", volume: 8, sound: "alarm" } : {}) }) });
    const j = await r.json().catch(() => ({})); return r.ok && j?.code === 200 ? { ok: true, msg: "Bark 已受理" } : { ok: false, msg: `Bark 未受理（${Number(j?.code) || r.status}）` };
  } catch (e) { return { ok: false, msg: "推送没发出去：" + (e.name === "TimeoutError" ? "超时" : "网络异常") }; }
}
module.exports = { key, push };
