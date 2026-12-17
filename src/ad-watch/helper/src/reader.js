// 内嵌浏览器：只开两个页面（千川首页、全域投放计划），按页面上看到的数取
const { homeSource } = require("./report-source");
const { BrowserWindow } = require("electron");
const { verificationState, waitForHuman } = require("./verification");
async function bounded(promise, ms, message) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error(message)), ms);
    })]);
  } finally { clearTimeout(timer); }
}
const BASE = "https://qianchuan.jinritemai.com";
const wait = ms => new Promise(r => setTimeout(r, ms));
const HASH = p => "#uni=" + encodeURIComponent(JSON.stringify({ ad: JSON.stringify({ p: String(p), ps: "50", sf: "create_time", st: "desc" }) }));
class Reader {
  constructor(aavid) { this.aavid = aavid; this.win = {}; this.busy = Promise.resolve(); }
  async page(name) {
    let w = this.win[name];
    if (!w || w.isDestroyed()) {
      w = this.win[name] = new BrowserWindow({ width: 1500, height: 950, show: false, title: "千川后台", webPreferences: { partition: "persist:qianchuan", backgroundThrottling: false } });
      if (!this.restricted) {
        this.restricted = true;
        w.webContents.session.setPermissionRequestHandler((_wc,_permission,callback) => callback(false));
        w.webContents.session.setPermissionCheckHandler(() => false);
        w.webContents.session.on("will-download", event => event.preventDefault());
      }
      w.on("close", e => { if (!w.forceClose) { e.preventDefault(); w.hide(); } });
      w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\/([\w-]+\.)*(jinritemai|oceanengine)\.com\//.test(url)) w.loadURL(url); return { action: "deny" }; });
      await w.loadURL("about:blank"); // 先有页面，时区设置才不会卡住
      w.webContents.debugger.attach("1.3");
      await w.webContents.debugger.sendCommand("Emulation.setTimezoneOverride", { timezoneId: "Asia/Shanghai" });
    }
    return w;
  }
  js(w, fn, arg) {
    if (fn !== verificationState) {
      const u = new URL(w.webContents.getURL());
      if (u.origin !== BASE || !["/home", "/uni-prom"].includes(u.pathname.replace(/\/$/, "")) ||
          u.searchParams.get("aavid") !== this.aavid) throw Error("请核对千川账号和页面");
    }
    return bounded(w.webContents.executeJavaScript(`(${fn})(${JSON.stringify(arg ?? null)})`, true), 15000, "千川页面响应超时"); }
  async verification(w) {
    if (w.isDestroyed() || w.webContents.isLoadingMainFrame()) return "unknown";
    try { return await this.js(w, verificationState); } catch { return "unknown"; }
  }
  async check(w) {
    const state = await this.verification(w);
    if (state === "required") throw Object.assign(Error("千川要人工验证"), { captcha: true, w });
    return state === "clear";
  }
  async until(w, fn, arg, ms = 25000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await this.check(w)) {
        try { const v = await this.js(w, fn, arg); if (v) return v; } catch {}
      }
      await wait(500);
    }
    return null;
  }
  waitHuman(w, confirmed) { return waitForHuman(w, () => this.verification(w), wait, confirmed); }
  async open(w, url) {
    try { await bounded(w.loadURL(url), 35000, "千川页面加载超时"); }
    catch (e) {
      if (e.code === "ERR_ABORTED") return;
      if (!w.isDestroyed()) { w.webContents.stop(); await this.check(w); }
      throw e;
    }
  }
  // 同一时间只做一件事：依次读取两个看板
  run(job) { const r = this.busy.then(job, job); this.busy = r.catch(() => {}); return r; }
  needLogin(w) { const u = w.webContents.getURL(); return !u.startsWith(BASE + "/") || /login/.test(u); }

  async readHome() {
    const w = await this.page("home"); await this.open(w, `${BASE}/home?aavid=${this.aavid}`);
    const t = await this.until(w, () => { const t = document.body.innerText;
      const sw = [...document.querySelectorAll("*")].find(x => !x.children.length && x.textContent.trim() === "切至账户视图"); // 新登录默认是店铺视图
      if (sw && !window.__sw) { window.__sw = 1; sw.click(); return null; }
      return /账户整体消耗\(元\)\s*\n\s*[\d,]+/.test(t) ? t : null; });
    if (!t) { if (this.needLogin(w)) throw Object.assign(Error("需要登录千川"), { login: true }); throw Error("首页没读到数据概览"); }
    const m = t.match(/账户整体消耗\(元\)\s*\n\s*([\d,]+)\s*\n?\s*(\.\d+)?/), cost = +(m[1] + (m[2] || "")).replace(/,/g, "");
    // 首页卡片显示哪几项跟着登录人的自定义走，所以用首页自己的查询，固定取「整体支付ROI」这套口径
    // Extra.refer 只描述页面来源。资源不可用时省略，保留账户筛选及报表口径。
    const refer = await bounded(homeSource(w.webContents.debugger), 2500, "首页来源读取超时").catch(() => null);
    const k = await this.js(w, async ({ aavid, refer }) => {
      const bj = new Date(Date.now() + 8 * 3600e3).toISOString(), c = (Field, Values) => ({ Field, Operator: 7, Values });
      const K = { roi: "total_prepay_and_pay_order_roi2", gmv: "total_pay_order_gmv_include_coupon_for_roi2", orders: "total_pay_order_count_for_roi2" };
      const body = { StartTime: bj.slice(0, 10) + " 00:00:00", EndTime: bj.slice(0, 10) + " " + bj.slice(11, 19), DataSetKey: "home_cost_uni_prom", Metrics: ["stat_cost_for_roi2", ...Object.values(K)], Dimensions: ["stat_time_hour"],
        Filters: { ConditionRelationshipType: 1, Conditions: [c("ignore_zero_dimension", ["on"]), c("advertiser_id", [aavid]), c("fill_stat_time", ["on"]), c("adlab_mode_fork", ["1"]), c("query_self_data", ["off"])] } };
      if (refer) body.Extra = { refer };
      try { const r = await fetch(`/ad/api/data/v1/common/statQuery?gfversion=1.0.0.2130&aavid=${aavid}&reqFrom=content_uni_data`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); const T = j.data.StatsData.Totals; return Object.fromEntries(Object.entries(K).map(([n, f]) => [n, T[f] ? T[f].Value : null])); } catch (e) { return { roi: null, gmv: null, orders: null, why: String(e) }; }
    }, { aavid: this.aavid, refer });
    if (!await this.check(w)) throw Error("首页仍在跳转");
    if (k.why) throw Error("首页成交数据未返回");
    for (const key of ["roi", "orders", "gmv"]) {
      if (k[key] != null) {
        k[key] = Number(k[key]);
        if (!Number.isFinite(k[key])) throw Error("首页指标格式变化");
      }
    }
    return { cost, ...k };
  }
  static grab = () => {
    const num = s => { const m = String(s || "").replace(/,/g, "").match(/-?\d+(\.\d+)?/); return m ? +m[0] : 0; };
    const txt = document.body.innerText;
    const tables = [...document.querySelectorAll("table")];
    const heads = [...document.querySelectorAll("th")].map(h => h.innerText.trim()).filter((h, i, a) => a.indexOf(h) === i);
    const col = k => heads.findIndex(h => h.startsWith(k));
    const c = { cost: col("整体消耗"), orders: col("整体成交订单数"), gmv: col("整体成交金额"), roi: col("整体支付ROI"), status: col("计划状态"), set: col("投放设置") };
    const rows = [];
    for (const tr of document.querySelectorAll("tr")) {
      const id = (tr.innerText.match(/ID：(\d{10,})/) || [])[1], sw = tr.querySelector(".ovui-switch"); if (!id || !sw) continue;
      const td = [...tr.children].map(x => x.innerText.trim()), set = td[c.set] || "";
      rows.push({ id, name: (tr.innerText.match(/^.*\n?.*?(\S*(?:全域投放|全店托管|全域推广)\S+)/m) || [])[1] || id, on: sw.classList.contains("ovui-switch--checked"),
        status: (td[c.status] || "").split("\n")[0], budget: num((set.match(/每日预算\s*([\d,.]+)/) || [])[1]), target: num((set.match(/ROI目标\s*([\d.]+)/) || [])[1]),
        cost: num(td[c.cost]), orders: num(td[c.orders]), gmv: num(td[c.gmv]), roi: num(td[c.roi]) });
    }
    const one = k => num((txt.match(new RegExp(k + "\\(元\\)\\s*\\n\\s*([\\d,.]+)")) || [])[1]);
    return { rows, missing: Object.entries(c).filter(([, v]) => v < 0).map(x => x[0]), total: num((txt.match(/共(\d+)条计划/) || [])[1]), balance: one("千川可用余额"), budget: one("千川日预算") };
  }
  tab(w, name) { return this.js(w, n => { const e = [...document.querySelectorAll("*")].find(x => !x.children.length && x.textContent.trim() === n); e && e.click(); return !!e; }, name); }
  // 全域投放 → 推商品 → 商品自选 / 全店托管
  async toGoods(w, kind) {
    if (!(await this.until(w, () => /推商品/.test(document.body.innerText) && /推直播间/.test(document.body.innerText)))) return false;
    await wait(800); await this.tab(w, "推商品");
    if (!(await this.until(w, () => /商品自选/.test(document.body.innerText) && /全店托管/.test(document.body.innerText)))) return false;
    await this.tab(w, kind); return true;
  }
  // 表格里必须是这个页签的计划才算数：托管计划名字前带「全店托管」标
  onTab(w, kind, ms) { return this.until(w, k => { const r = [...document.querySelectorAll("tr")].filter(t => /ID：\d{10,}/.test(t.innerText) && t.querySelector(".ovui-switch")); return r.length && /共\d+条计划/.test(document.body.innerText) && r.every(t => t.innerText.includes("全店托管") === (k === "全店托管")); }, kind, ms); }
  async readPlans() {
    const w = await this.page("plans"); const all = new Map(); let head = null, expected = 0;
    for (let p = 1; p <= 10; p++) {
      await this.open(w, "about:blank"); await this.open(w, `${BASE}/uni-prom?aavid=${this.aavid}&ct=1${HASH(p)}`);
      if (!(await this.toGoods(w, "商品自选"))) { if (this.needLogin(w)) throw Object.assign(Error("需要登录千川"), { login: true }); throw Error("计划页没打开"); }
      let ok = await this.onTab(w, "商品自选", 12000); if (!ok) { await this.tab(w, "商品自选"); ok = await this.onTab(w, "商品自选", 12000); } if (!ok) throw Error("计划列表没读到");
      await wait(1500); if (!(await this.onTab(w, "商品自选", 1000))) throw Error("计划列表读到一半变了"); const g = await this.js(w, Reader.grab);
      if (g.missing.length) throw Error("计划表少了列：" + g.missing.join("、"));
      head = head || g; expected = g.total; const before = all.size; g.rows.forEach(r => all.set(r.id, { ...r, kind: "自选" }));
      if (all.size >= expected || all.size === before) break;
    }
    const got = all.size;
    await this.tab(w, "全店托管"); const shop = await this.onTab(w, "全店托管", 10000); await wait(1000);
    const t = shop ? await this.js(w, Reader.grab) : { missing: ["-"] }; if (!t.missing.length) t.rows.filter(r => !all.has(r.id)).forEach(r => all.set(r.id, { ...r, kind: "托管" }));
    if (!await this.check(w)) throw Error("计划页仍在跳转");
    return { plans: [...all.values()], balance: head.balance, budget: head.budget, shopMissing: !!t.missing.length, unread: Math.max(0, expected - got) + (t.missing.length ? 0 : Math.max(0, t.total - t.rows.length)) };
  }
  async touch(plan) { const w = await this.page("touch"); await this.open(w, `${BASE}/uni-prom?aavid=${this.aavid}&ct=1&adId=${plan.id}`); w.show(); w.focus(); }
  async login(onReturn) {
    const w = await this.page("login");
    if (w.isVisible()) { w.focus(); return; }
    if (this.loginListener) w.webContents.off("did-finish-load", this.loginListener);
    this.loginListener = async () => {
      const url = new URL(w.webContents.getURL());
      if (url.protocol !== "https:" || !["fxg.jinritemai.com", "qianchuan.jinritemai.com"].includes(url.hostname)
          || /login|passport|verify/i.test(url.pathname) || await this.verification(w) !== "clear") return;
      w.webContents.off("did-finish-load", this.loginListener);
      onReturn();
    };
    w.webContents.on("did-finish-load", this.loginListener);
    w.show(); w.focus();
    await this.open(w, "https://fxg.jinritemai.com/login/common");
  }
}
module.exports = { Reader };
