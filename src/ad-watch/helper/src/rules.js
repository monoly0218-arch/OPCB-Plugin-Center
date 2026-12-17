// 红线规则：纯函数，界面和后台共用。数值都在设置里改。
const DEFAULTS = { noOrderSpend: 35, minSpend: 50, bigGmv: 500, tolerancePct: 5, budgetPct: 90, ignoreMinutes: 60 };
function judge(p, r = DEFAULTS) {
  if (!p.on) return { level: "off", why: "已关停" };
  if (p.orders === 0) {
    if (p.cost >= r.noOrderSpend) return { level: "red", rule: "noOrder", why: `花了 ¥${p.cost.toFixed(2)}，一单没出` };
    if (p.cost >= r.noOrderSpend * 0.6) return { level: "warn", why: `¥${p.cost.toFixed(2)} 还没出单` };
    return { level: "ok", why: "" };
  }
  if (p.cost < r.minSpend || !p.target) return { level: "ok", why: "" };
  const line = p.gmv >= r.bigGmv ? p.target * (1 - r.tolerancePct / 100) : p.target; // 成交多，允许低一点
  if (p.roi < line) return { level: "red", rule: "roi", why: `ROI ${p.roi.toFixed(2)}，低于红线 ${line.toFixed(2)}` };
  if (p.roi < p.target) return { level: "warn", why: `ROI 低于目标 ${p.target.toFixed(2)}，成交多，先放行` };
  return { level: "ok", why: "" };
}
function accountAlert(a, r = DEFAULTS) {
  if (!a || !a.budget) return null;
  const pct = a.cost / a.budget * 100;
  return pct >= r.budgetPct ? `今天花掉日预算的 ${pct.toFixed(0)}%` : null;
}
const short = n => n.replace(/^20\d\d-\d\d-\d\d_/, "").replace(/^商品全域投放_?/, "").replace(/^全域推广_.*推商品.*$/, "全域推广（转投）").replace(/^商品全店托管.*$/, "全店托管") || n;
// 一句话说清：哪条计划、花了多少、怎么了、建议做什么
function sentence(p, j) {
  const who = `「${short(p.name)}」今天花了 ${Math.round(p.cost)} 元`;
  return p.orders === 0 ? `${who}，一单没出，建议关停。` : `${who}，出了 ${p.orders} 单，ROI ${p.roi.toFixed(2)}，${/演示/.test(j.why) ? "这是一次演示，不用处理。" : "低于红线，建议关停或调控价。"}`;
}
module.exports = { short, sentence, DEFAULTS, judge, accountAlert };
