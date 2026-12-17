let S = null, mini = false, setting = false, all = false, beepT = null;
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const y = (n, d = 2) => n == null ? "没读到" : "¥" + n.toLocaleString("zh-CN", { minimumFractionDigits: d, maximumFractionDigits: d });
const hm = t => new Date(t).toLocaleTimeString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false, hour: "2-digit", minute: "2-digit" });
const short = n => n.replace(/^20\d\d-\d\d-\d\d_/, "").replace(/^商品全域投放_?/, "").replace(/^全域推广_.*?(推商品).*$/, "全域推广 · 推商品（转投）").replace(/^商品全店托管.*$/, "全店托管") || n;
const ago = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function beep() { try { const c = beep.c ||= new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .12; o.connect(g).connect(c.destination); o.start(); o.frequency.setValueAtTime(660, c.currentTime + .18); o.stop(c.currentTime + .36); } catch {} }
const boardName = b => b === "plans" ? "执行看板" : "主面板";
const stamp = (d, b) => {
  const at = d[b + "At"];
  if (!at) return "等待读取";
  const day = t => new Date(t + 8 * 3600e3).toISOString().slice(5, 10);
  return (day(at) === day(Date.now()) ? "" : day(at) + " ") + hm(at) + " 更新";
};
function head() {
  const n = S.alerts.length, d = S.snap, e = S.err;
  const stale = !S.busy && S.next && Date.now() - S.next > 60000;
  $("dot").className = "dot " + (n ? "red" : e || !d || stale ? "off" : "");
  $("s1").textContent = S.recovering ? "正在核对新数据" : e?.captcha ? "刷新暂停，等待人工验证" :
    e?.login ? "需要登录千川" : e ? boardName(e.board) + "未更新" :
    n ? `${n} 条计划碰到红线` : stale ? "刷新已延迟" : d ? "监控中" : "投放监控";
  $("s1").textContent += " · 尾号 " + S.cfg.suffix;
  const mode = "只提醒";
  $("s2").textContent = e?.captcha ? "点刷新图标可找回验证窗口" :
    S.busy ? `正在读取${boardName(S.active)}… · ${mode}` :
    mini && d?.homeAt && !e ? `花 ${y(d.account.cost)} · ROI ${d.account.roi == null ? "—" : d.account.roi.toFixed(2)} · ${d.account.orders ?? "—"} 单` :
    S.next ? `${boardName(S.nextBoard)} ${ago(S.next - Date.now())} 后刷新 · ${mode}` : "正在打开千川…";
  const retry = $("verified");
  if (retry) retry.hidden = !e?.captcha || Date.now() - e.t < 15000;
  $("bR").disabled = !!S.busy && !e?.captcha;
  $("bR").title = e?.captcha ? "显示验证窗口" : e ? "重试未更新的看板" : "立即刷新两个看板";
  $("bR").setAttribute("aria-label", $("bR").title);
}
function planRow(p) {
  const w = p.j.why && p.j.level !== "ok" ? `<div class="w">${esc(p.j.why)}</div>` : "";
  return `<div class="p ${p.j.level}" title="${esc(p.name)}&#10;ID ${p.id}"><div class="n">${esc(short(p.name))}</div><div class="act"><button class="lk" data-a="touch" data-id="${p.id}">调控价</button><span class="lab">${p.on ? "投放中" : "已关"}</span></div><div class="m num">花 ${y(p.cost)} · ${p.orders} 单 · ROI ${p.roi.toFixed(2)} / 目标 ${p.target.toFixed(2)}</div>${w}</div>`;
}
function render() {
  if (!S) return; document.body.className = (S.alerts.length ? "alarm " : "") + (mini ? "mini" : ""); head();
  if (S.alerts.length && S.cfg.sound) { beepT ||= setInterval(beep, 2500); } else { clearInterval(beepT); beepT = null; }
  phonePanel.sync(setting, S.phones);
  $("bS").setAttribute("aria-pressed", String(setting));
  if ($("main").contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
  const d = S.snap; let h = "";
  if (!setting && S.phones.error) h += `<div class="msg">${esc(S.phones.error)}</div>`;
  if (S.err?.captcha) h += '<div class="msg">请在千川窗口完成人工验证。验证后会自动核对新数据。<br><button data-a="refresh">显示验证窗口</button> <button id="verified" hidden data-a="verified">已验证成功，重新读取</button></div>';
  else if (S.err?.login) h += '<div class="msg">请登录千川。登录后若未恢复，点右上角刷新。<br><button data-a="login">打开千川登录</button></div>';
  else for (const e of Object.values(S.errors)) h += `<div class="msg">${boardName(e.board)}未更新，${esc(e.msg)}。${d?.[e.board + "At"] ? "保留上次数据。" : "稍后自动重试。"}</div>`;
  for (const a of S.alerts) h += `<section class="al" role="alert"><div class="t"><span>${a.drill ? "演示告警" : "红线告警"}</span><span class="num" data-since="${a.since}">${ago(Date.now() - a.since)} / 5:00</span></div><div class="n">${esc(short(a.plan.name))}</div><div class="y">${esc(a.say)}</div><div class="m num">${esc(a.why)} · 成交 ${y(a.plan.gmv, 0)} · 目标 ${a.plan.target.toFixed(2)}</div><div class="b two"><button data-a="touch" data-id="${a.id}">去调控价</button><button data-a="ignore" data-id="${a.id}">忽略</button></div></section>`;
  if (setting) { const r = S.cfg.rules, f = (k, t, s) => `<label><span>${t}<small>${s}</small></span><input type="number" min="0" data-k="${k}" value="${r[k]}"></label>`;
    h += `<h2>红线设置<span>改完自动保存</span></h2><div class="card set">${f("noOrderSpend", "没出单，花到多少报警（元）", "现在一单成本大约 35 元")}${f("minSpend", "花到多少才看 ROI（元）", "花得太少，ROI 不准")}${f("bigGmv", "成交到多少可以放宽（元）", "成交多，ROI 可以低一点")}${f("tolerancePct", "放宽多少（%）", "低于目标这么多以内不报警")}${f("budgetPct", "账户花掉日预算多少提醒（%）", "总看板的进度条变红")}${f("ignoreMinutes", "忽略后多久再提醒（分钟）", "还在红线下就再报一次")}<label><span>响铃</span><button class="sw ${S.cfg.sound ? "on" : ""}" role="switch" aria-checked="${S.cfg.sound}" aria-label="响铃" data-a="cfg" data-c="sound"></button></label><div class="ft"><button class="lk" data-a="drill">本机演练</button><button class="lk" data-a="login">打开千川</button><button class="lk" data-a="quit">退出监控</button></div></div>`; }
  if (d) {
    const a = d.account, pct = a.budget && a.cost != null ? a.cost / a.budget * 100 : null;
    h += `<div class="card total"><div class="row lab"><span>今天花了</span><span>主面板 · ${stamp(d, "home")}</span></div><div class="big num">${y(a.cost)}</div><div class="bar"><i class="${S.accountAlert ? "hot" : ""}" style="width:${Math.min(100, pct)}%"></i></div><div class="row lab num"><span>日预算 ${y(a.budget, 0)}，用了 ${pct == null ? "—" : pct.toFixed(0) + "%"}</span><span>余额 ${y(a.balance)}</span></div><div class="kp"><div><span class="lab">支付 ROI</span><b class="num">${a.roi == null ? "—" : a.roi.toFixed(2)}</b></div><div><span class="lab">成交金额</span><b class="num">${y(a.gmv, 0)}</b></div><div><span class="lab">成交订单</span><b class="num">${a.orders ?? "—"}</b></div></div></div>`;
    const rank = { red: 0, warn: 1, ok: 2, off: 3 }, ps = [...d.plans].sort((x, z) => rank[x.j.level] - rank[z.j.level] || z.cost - x.cost), hot = ps.filter(p => p.cost >= 1 || p.j.level === "red"), rest = ps.filter(p => !hot.includes(p));
    h += `<h2>执行看板<span>${stamp(d, "plans")}${d.plansAt ? ` · ${d.plans.filter(p => p.on).length} 在投，${d.plans.filter(p => !p.on).length} 已关` : ""}</span></h2><div class="card">${(all ? hot.concat(rest) : hot).map(planRow).join("")}${rest.length ? `<button class="more" data-a="all">${all ? "收起" : `另外 ${rest.length} 条今天花费不到 1 元，展开`}</button>` : ""}</div>`;
    if (d.shopMissing) h += '<div class="msg">全店托管未读到，当前仅有商品自选。</div>';
    if (d.unread) h += `<div class="msg">还有 ${d.unread} 条计划没读到。</div>`;
  }
  if (S.log.length && !mini) { const nm = id => { const p = d && d.plans.find(p => p.id === id); return p ? short(p.name) + " · " : ""; }; h += `<h2>处理记录</h2><div class="card lg">${S.log.slice(0, 6).map(l => `<div><time class="num">${hm(l.t)}</time><span>${esc(nm(l.id) + l.text)}</span></div>`).join("")}</div>`; }
  const m = $("scroll"), top = m.scrollTop; $("main").innerHTML = h; m.scrollTop = top; head();
}
$("main").addEventListener("click", async e => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, id = b.dataset.id;
  if (a === "all") { all = !all; return render(); } if (a === "cfg") return api.do("cfg", { [b.dataset.c]: !S.cfg[b.dataset.c] });
  if (a === "drill") setting = false; api.do(a, { id }); });
$("main").addEventListener("change", e => { const k = e.target.dataset.k; if (k && e.target.value !== "") { const v = Math.max(0, +e.target.value); e.target.blur(); api.do("cfg", { rules: { [k]: v } }); } });
$("bR").onclick = () => api.do("refresh"); $("bS").onclick = () => { setting = !setting; if (mini) api.do("mini", { on: false }); render(); $("scroll").scrollTop = 0; }; $("bM").onclick = () => api.do("mini", { on: !mini });
api.onState(s => { S = s; render(); }); api.onMini(m => { mini = m; $("bM").style.transform = m ? "rotate(180deg)" : ""; render(); });
setInterval(() => { if (!S) return; head(); document.querySelectorAll("[data-since]").forEach(x => x.textContent = ago(Date.now() - x.dataset.since) + " / 5:00"); }, 1000);
api.do("state").then(s => { S = s; render(); });
