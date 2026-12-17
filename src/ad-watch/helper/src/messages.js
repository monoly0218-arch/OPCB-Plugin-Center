// Same formatter for the local preview and Bark. No ad account identifiers.
const messages = (() => {
  const formats = { brief: "一句话", plan: "计划定位", detail: "详细数据", custom: "自定义" };
  const sample = {
    plan: { name: "夏日上新", id: "12345678", cost: 80, orders: 3, roi: 1.95, target: 2.2, gmv: 156 },
    why: "ROI 1.95，低于红线 2.20"
  };
  const initial = "「{计划}」{原因}，已花 {花费} 元，{建议}。";
  function fields({ plan: p, why }) {
    return { 计划: p.name, ID: p.id, 原因: why, 花费: p.cost.toFixed(2), 订单: p.orders,
      ROI: p.roi.toFixed(2), 目标: p.target.toFixed(2), 成交: p.gmv.toFixed(2),
      建议: p.orders === 0 ? "建议关停" : "建议关停或调控价" };
  }
  const tokens = Object.keys(fields(sample)).map(k => "{" + k + "}");
  function validate({ format, template }) {
    if (!Object.hasOwn(formats, format)) return "请选择文案格式";
    if (format !== "custom") return "";
    if (!template?.trim()) return "请输入提醒文案";
    if (template.length > 200) return "文案最多 200 字";
    let rest = template;
    for (const token of tokens) rest = rest.replaceAll(token, "");
    if (/[{}]/.test(rest)) return "有未识别的字段，请点下方字段插入";
    return "";
  }
  function formatAlert(person, alert) {
    const f = fields(alert);
    const plan = "「" + f.计划 + "」 · ID " + f.ID;
    switch (person.format) {
      case "plan": return plan + "\n" + f.原因;
      case "detail": return [plan, f.原因 + "（目标 ROI " + f.目标 + "）",
        "花费 ¥" + f.花费 + " · " + f.订单 + " 单 · 成交 ¥" + f.成交, f.建议 + "。"].join("\n");
      case "custom": return person.template.replace(/\{([^{}]+)\}/g, (_, name) => f[name]);
      default: return "「" + f.计划 + "」" + (f.订单 === 0 ? f.原因 : "花了 ¥" + f.花费 + "，" + f.原因) + "，" + f.建议 + "。";
    }
  }
  return { formats, sample, tokens, initial, validate, formatAlert };
})();
if (typeof module !== "undefined") module.exports = messages;
