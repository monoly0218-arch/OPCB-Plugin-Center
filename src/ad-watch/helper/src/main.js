const { app, BrowserWindow, ipcMain, screen, safeStorage } = require("electron");
const fs = require("fs"), path = require("path");
const { DEFAULTS, judge, accountAlert, sentence } = require("./rules"); const { Reader } = require("./reader"); const { Phones } = require("./phones");
let phones;
const { createHash } = require("node:crypto");
const [viewer, account] = fs.readFileSync(path.join(__dirname, "../../identity"), "utf8").trim().split("\n");
if (!/^[a-f0-9]{64}$/.test(viewer) || !/^\d{6,24}$/.test(account)) process.exit(11);
const profile = path.join(app.getPath("appData"), "OPCB-AdWatch", createHash("sha256").update(viewer).digest("hex"), account);
fs.mkdirSync(profile, { recursive: true, mode: 0o700 });
app.setPath("userData", profile);
app.setPath("sessionData", profile);
if (!app.requestSingleInstanceLock()) process.exit(12);
const file = () => path.join(app.getPath("userData"), "state.json");
const { Monitor } = require("./monitor");
let win, reader, monitor, snap = null, ignored = {}, alerts = {}, log = [], shrunk = false;
let cfg = { aavid: account, sound: true, callAfter: 60, rules: { ...DEFAULTS } };
const W = 400, H = 720, MINI = 64;
const save = () => fs.writeFileSync(file(), JSON.stringify({ cfg, ignored, log: log.slice(0, 200) }), {mode: 0o600});
const note = (text, id) => { log.unshift({ t: Date.now(), text, id }); save(); };
function view() {
  const plans = (snap ? snap.plans : []).map(p => ({ ...p, j: judge(p, cfg.rules) }));
  const publicCfg = { suffix: account.slice(-4), sound: cfg.sound, rules: cfg.rules };
  return { snap: snap && { ...snap, plans }, ...monitor.state(), cfg: publicCfg, phones: phones.view(), alerts: Object.values(alerts), log: log.slice(0, 20), accountAlert: snap && accountAlert(snap.account, cfg.rules) };
}
function emit(data) {
  process.stdout.write("ADWATCH " + JSON.stringify(data) + "\n");
}
function push() {
  if (!win || win.isDestroyed()) return;
  const state = view();
  win.webContents.send("state", state);
  const { err, busy, active, recovering, due, accountAlert, snap } = state;
  if (!busy && loginCompleted) {
    loginCompleted = false;
    if (err?.login) queueMicrotask(() => monitor.tick(true));
  }
  const plans = snap?.plans.map(({ id, name, kind, cost, orders, roi, target, j, on }) =>
    ({ id, name: name.slice(0, 160), kind, cost, orders, roi, target, level: j.level, why: j.why, on }));
  emit({ type: "data", busy, active, recovering, due, accountAlert,
    error: err && (err.captcha ? "captcha" : err.login ? "login" : err.board),
    homeAt: snap?.homeAt, plansAt: snap?.plansAt, account: snap?.account,
    shopMissing: snap?.shopMissing, unread: snap?.unread, plans });
}
function scan() {
  const now = Date.now(), live = new Set();
  for (const p of snap.plans) {
    const j = judge(p, cfg.rules); if (j.level !== "red" || (ignored[p.id] || 0) > now) continue;
    live.add(p.id);
    if (!alerts[p.id] || alerts[p.id].drill) { alerts[p.id] = { id: p.id, plan: p, why: j.why, say: sentence(p, j), since: now }; note(`告警：${j.why}`, p.id); } else Object.assign(alerts[p.id], { plan: p, why: j.why, say: sentence(p, j) });
  }
  for (const id of Object.keys(alerts)) if (!live.has(id) && !alerts[id].drill) { delete alerts[id]; note("告警解除：数据回到红线以上或已关停", id); }
  if (Object.keys(alerts).length) raise();
}
// 手机：一报警先推一条；过 callAfter 秒还没人处理，再推一条连响的
async function phone(event) {
  const results = await phones.send(event);
  for (const r of results) note((event.repeat ? "连响提醒" : "手机提醒") + " · " + r.name + " · " + r.msg, event.alert?.id);
  if (results.length) push();
  return results;
}
setInterval(() => { for (const a of Object.values(alerts)) {
  if (a.drill) continue; // A screen rehearsal must not message the whole team.
  if (!a.p1) { a.p1 = true; phone({ alert: a }); }
  else if (!a.p2 && Date.now() - a.since >= cfg.callAfter * 1000) { a.p2 = true; phone({ alert: a, repeat: true }); }
} }, 1000);
const failures = {};
function health(err) {
  const f = failures[err.board] ||= { since: Date.now(), told: false };
  if (err.captcha || err.login) raise();
  if (f.told || !(err.captcha || err.login || Date.now() - f.since > 8 * 60e3)) return;
  f.told = true;
  const name = err.board === "plans" ? "执行看板" : "主面板";
  phone({ health: { title: "投放监控 · " + name, body: err.captcha ? "千川需要人工验证，刷新已暂停。" :
    err.login ? "千川登录过期了，请回电脑重新登录。" : name + "连续没读到新数据，请回电脑查看。" } });
}
function raise() { if (win.getBounds().height < 200) resize(false); win.showInactive(); win.moveTop(); win.flashFrame(true); }
function resize(mini) { const a = screen.getDisplayMatching(win.getBounds()).workArea, b = win.getBounds(), h = mini ? MINI : Math.min(H, a.height - 24); win.setBounds({ x: b.x, y: Math.max(a.y, Math.min(b.y, a.y + a.height - h)), width: W, height: h }); win.webContents.send("mini", mini); }
async function read(board) {
  return reader.run(() => board === "plans" ? reader.readPlans() : reader.readHome());
}
function accept(board, data, at) {
  const prev = snap || { account: {}, plans: [] };
  if (board === "plans") {
    if (data.plans.length < prev.plans.length * 0.8 && !shrunk) {
      shrunk = true;
      throw Error(`只读到 ${data.plans.length} 条计划，上次是 ${prev.plans.length} 条`);
    }
    shrunk = false;
    const { balance, budget, plans, unread, shopMissing } = data;
    snap = { ...prev, account: { ...prev.account, balance, budget }, plans, unread, shopMissing, plansAt: at };
    scan();
  } else {
    const { cost, roi, gmv, orders } = data;
    snap = { ...prev, account: { ...prev.account, cost, roi, gmv, orders }, homeAt: at };
  }
  delete failures[board];
}
app.on("second-instance", () => win && win.show());
app.whenReady().then(async () => {

  try { const s = JSON.parse(fs.readFileSync(file(), "utf8")); cfg = { ...cfg, sound: s.cfg.sound !== false, rules: { ...DEFAULTS, ...s.cfg.rules } }; ignored = s.ignored || {}; log = s.log || []; } catch {}

  phones = new Phones(path.join(app.getPath("userData"), "phones.enc"), safeStorage);
  reader = new Reader(cfg.aavid);
  monitor = new Monitor({ read, accept, changed: push, notify: health, note,
    verify: (w, confirmed) => reader.waitHuman(w, confirmed) });
  const a = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({ width: W, height: Math.min(H, a.height - 24), x: a.x + a.width - W - 12, y: a.y + 12, frame: false, resizable: false, maximizable: false, fullscreenable: false, skipTaskbar: false, backgroundColor: "#f5f6f7", title: "投放监控", show: false, webPreferences: { preload: path.join(__dirname, "preload.js"), backgroundThrottling: false } });
  win.webContents.setWindowOpenHandler(() => ({action:"deny"}));
  win.webContents.on("will-navigate", e => e.preventDefault());
  win.setAlwaysOnTop(true, "screen-saver"); win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.on("closed", () => app.exit(0));
  await win.loadFile(path.join(__dirname, "index.html")); emit({type:"ready"});
});
app.on("before-quit", () => { for (const w of BrowserWindow.getAllWindows()) w.forceClose = true; });
let loginCompleted = false;
function login() {
  return reader.login(() => {
    if (monitor.state().busy) loginCompleted = true;
    else monitor.tick(true);
  });
}
let started = false;
const input = require("node:readline").createInterface({input:process.stdin});
input.on("close", () => app.exit(0));
input.on("line", async command => {
  if (command === "stop") return app.exit(0);
  if (!win || !monitor) return;
  if (command === "start" && !started) {
    started = true;
    win.showInactive();
    return monitor.tick();
  }
  if (!started) return;
  if (command === "show") { resize(false); win.show(); win.focus(); }
  if (command === "refresh") monitor.tick(true);
  if (command === "login") await login().catch(() => emit({type:"loginFailed"}));
});
ipcMain.handle("do", async (_e, what, x = {}) => {
  if (!win || _e.sender !== win.webContents || _e.senderFrame !== win.webContents.mainFrame) return;
  const plan = snap && snap.plans.find(p => p.id === x.id);
  if (what === "state") return view();
  if (what === "verified") return monitor.retryAfterHuman();
  if (what === "refresh") return monitor.tick(true);
  if (what === "mini") return resize(!!x.on);
  if (what === "quit") return app.exit(0);
  if (what === "login") return login();
  if (what === "touch" && plan) { note("打开千川调控价", plan.id); push(); return reader.touch(plan); }
  if (what === "ignore") {
    if (alerts[x.id]?.drill) { delete alerts[x.id]; return push(); }
    ignored[x.id] = Date.now() + cfg.rules.ignoreMinutes * 60e3; delete alerts[x.id]; note(`忽略 ${cfg.rules.ignoreMinutes} 分钟`, x.id); return push(); }
  if (what === "barktest") {
    if (!x.id || !phones.rows.some(p => p.id === x.id && p.enabled)) return { ok: false, msg: "请先开启此人的提醒" };
    const [result] = await phone({ testId: x.id });
    return result;
  }
  if (what === "phoneSave") {
    const result = phones.save(x);
    if (result.ok) push();
    return result;
  }
  if (what === "cfg") {
    if (typeof x.sound === "boolean") cfg.sound = x.sound;
    for (const k of Object.keys(DEFAULTS)) if (Number.isFinite(x.rules?.[k])) cfg.rules[k] = x.rules[k];
    save(); if (snap) scan(); return push();
  }
  if (what === "drill" && snap) { const p = [...snap.plans].filter(p => p.on && !alerts[p.id]).sort((a, b) => b.cost - a.cost)[0]; if (!p) return; alerts[p.id] = { id: p.id, plan: p, why: x.why || `ROI ${p.roi.toFixed(2)}，低于红线（演示）`, since: Date.now(), drill: true }; alerts[p.id].say = sentence(p, { why: "演示" }); raise(); return push(); }
});
