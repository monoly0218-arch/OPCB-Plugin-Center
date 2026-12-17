export const inject = ["react", "pages", "host", "relay"];
const payload = "__ARCHIVE__";
// Tabler Icons, chart-bar, MIT (Paweł Kuna).
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -6"/><path d="M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -10"/><path d="M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -14"/><path d="M4 20h14"/></svg>';
const styles = `
.aw-root{--ink:#1c2534;--low:#626e80;--line:#e2e6eb;--paper:#fff;--fill:#f5f7fa;--red:#bd3429;--green:#117a56;--amber:#96600c;--blue:#225bd7;height:100%;min-height:0;overflow:auto;background:var(--paper);color:var(--ink);font:14px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;font-variant-numeric:tabular-nums;container-type:inline-size}
.aw-root *{box-sizing:border-box}
.aw-root main{max-width:1050px;margin:auto;padding:30px clamp(18px,4cqw,52px) 56px}
.aw-root h1,.aw-root h2,.aw-root p{margin:0}
.aw-root h1{font-size:23px;letter-spacing:-.5px}.aw-root h2{font-size:17px}
.aw-root .row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.aw-root header{border-bottom:1px solid var(--line);padding-bottom:18px}
.aw-root .muted,.aw-root small{font-size:13px;color:var(--low)}
.aw-root .actions{display:flex;flex-wrap:wrap;gap:8px}
.aw-root :is(button,input){font:inherit;color:inherit;background:var(--paper);padding:7px 14px;border:1px solid var(--line);border-radius:8px}
.aw-root button{cursor:pointer;font-weight:550;white-space:nowrap}
.aw-root button:disabled{opacity:.45;cursor:default}
.aw-root button:not(:disabled):hover{background:var(--fill)}
.aw-root button.primary{background:var(--blue);border-color:var(--blue);color:white}
.aw-root button.primary:not(:disabled):hover{background:#174cb7}
.aw-root :focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.aw-root .setup{max-width:520px;margin:10cqw auto}
.aw-root .setup h2{font-size:24px;margin-bottom:10px}
.aw-root .setup label{display:block;font-weight:600;margin-top:28px}
.aw-root .setup input{width:100%;padding:12px;margin:8px 0}
.aw-root .setup button{margin:20px 0;width:100%;padding:11px}
.aw-root .notice{padding:12px 15px;background:var(--fill);border-radius:9px;margin:18px 0;overflow-wrap:anywhere}
.aw-root .overview{padding:26px 0;border-bottom:1px solid var(--line)}
.aw-root .spend{font-size:39px;font-weight:670;letter-spacing:-1px;line-height:1.35}
.aw-root .track{height:5px;border-radius:4px;background:var(--line);margin:14px 0 8px;overflow:hidden}
.aw-root .track i{display:block;height:100%;background:var(--blue)}
.aw-root .metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:24px}
.aw-root .metrics b{display:block;font-size:21px}
.aw-root .list{margin:26px 0 12px}
.aw-root .plan{display:grid;grid-template-columns:minmax(0,1fr) 112px 75px 125px 72px;gap:12px;align-items:center;border-bottom:1px solid var(--line);padding:14px 0;text-align:right}
.aw-root .plan>:first-child{text-align:left;overflow-wrap:anywhere}
.aw-root .plan small{display:block;margin-top:3px}
.aw-root .red{color:var(--red)}.aw-root .ok{color:var(--green)}.aw-root .warn{color:var(--amber)}.aw-root .off{color:var(--low)}
.aw-root .labels{font-size:12px;color:var(--low);padding:8px 0}
.aw-root footer{margin-top:24px}
@container(max-width:700px){.aw-root .metrics{grid-template-columns:repeat(2,1fr)}.aw-root .plan{grid-template-columns:1fr 70px}.aw-root .plan>:nth-child(2),.aw-root .plan>:nth-child(3),.aw-root .plan>:nth-child(4){display:none}.aw-root .plan .mobile{display:block}}
@container(min-width:701px){.aw-root .plan .mobile{display:none}}
@media(prefers-color-scheme:dark){.aw-root{--ink:#eff2f7;--low:#aab4c4;--line:#373e48;--paper:#191d23;--fill:#262d37;--red:#ff9287;--green:#7adfb6;--amber:#f4bc71}}`;
function clock(t) {
  if (!t) return "等待读取";
  const bj = ms => new Date(ms + 28800000).toISOString();
  return (bj(t).slice(0,10) === bj(Date.now()).slice(0,10) ? "" : bj(t).slice(5,10) + " ") + bj(t).slice(11,16) + " 更新";
}
const dec = v => Number.isFinite(v) ? v.toFixed(2) : "—";
const money = v => Number.isFinite(v) ? "¥" + v.toLocaleString("zh-CN",{minimumFractionDigits:2,maximumFractionDigits:2}) : "—";
function accountId(value) {
  let id = value.trim();
  if (id.startsWith("https://")) {
    try {
      const u = new URL(id);
      if (u.origin !== "https://qianchuan.jinritemai.com" || u.username || u.password || u.searchParams.getAll("aavid").length !== 1) return "";
      id = u.searchParams.get("aavid");
    } catch { return ""; }
  }
  return /^\d{6,24}$/.test(id) ? id : "";
}
const exits = {11:"请检查广告账户 ID。",12:"这个账户已有监控窗口。",13:"请在 Mac 上使用。",14:"监控文件校验失败，请重新获取插件。",15:"运行库下载或校验失败，请检查网络后重试。",16:"运行库解压失败，请检查可用空间。"};
export function apply(ctx) {
  const R = ctx.react, h = R.createElement;
  const listeners = new Set();
  const subscribe = f => { listeners.add(f); return () => listeners.delete(f); };
  const viewer = () => {
    const c = ctx.relay.snapshot();
    const key = c.session?.viewer;
    if (c.denied || c.status === "disconnected" || !/^[a-f0-9]{64}$/.test(key)) return "";
    return c.scope || key;
  };
  let owner = viewer(), state = {}, job, alive = true;
  const update = next => { state = next; for (const f of listeners) f(); };
  function terminate() {
    const old = job;
    job = null;
    if (old?.proc) void old.proc.kill().catch(()=>{});
  }
  ctx.effect(() => {
    const off = ctx.relay.subscribe(() => {
      if (owner === viewer()) return;
      owner = viewer();
      terminate();
      update({});
    });
    return () => { alive = false; off(); terminate(); listeners.clear(); };
  });
  function stop() {
    if (!job?.proc || !state.ready) { terminate(); update({}); return; }
    update({...state, stopping:true});
    send("stop");
  }
  function send(command) {
    const current = job;
    if (!current?.proc) return;
    current.proc.write(command + "\n").catch(() => {
      if (current === job) { terminate(); update({message:"监控窗口已断开，请重新启动。"}); }
    });
  }
  async function start(id) {
    if (!alive || job || !owner || viewer() !== owner || !id) return;
    const current = job = {};
    update({id, stage:"正在校验监控文件…"});
    let buffer = "";
    function onStdout(chunk) {
      if (job !== current || !alive || state.stopping) return;
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      if (buffer.length > 1024*1024) buffer = "";
      for (const line of lines) {
        if (!line.startsWith("ADWATCH ")) continue;
        let data;
        try { data = JSON.parse(line.slice(8)); } catch { continue; }
        if (data.type === "download") update({id, stage:"正在下载 Mac 运行库，约 110 MB…"});
        if (data.type === "extract") update({id, stage:"正在校验并打开置顶看板…"});
        if (data.type === "ready" && !state.ready) { update({id, ready:true}); send("start"); }
        if (data.type === "loginFailed") update({...state, message:"千川登录页未打开，请检查网络后重试。"});
        if (data.type === "data" && state.ready) update({id, ready:true, data});
      }
    }
    try {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(owner));
      const partition = Array.from(new Uint8Array(digest), x=>x.toString(16).padStart(2,"0")).join("");
      if (job !== current || !alive) return;
      const p = await ctx.host.spawn("watch", {onStdout});
      if (job !== current || !alive) return await p.kill();
      current.proc = p;
      p.exited.then(code => {
        if (job !== current) return;
        job = null;
        update({message:code === 0 || state.stopping ? "监控已停止。" : exits[code] || "监控进程已退出，请检查 Mac 系统和本地进程权限。"});
      });
      await p.write(payload + "\n" + partition + "\n" + id + "\n");
    } catch {
      if (job !== current) return;
      terminate();
      update({message:"无法启动。请使用支持本机进程的 Mac 版 OPCB Work 并核对插件权限。"});
    }
  }
  const button = (title, onClick, primary=false, disabled=false) => h("button",{type:"button",className:primary?"primary":"",onClick,disabled},title);
  function Setup({message}) {
    const [value,setValue] = R.useState("");
    const id = accountId(value);
    return h("form",{className:"setup",onSubmit:e=>{e.preventDefault();start(id);}},
      h("h2",null,"连接千川账户"),
      h("p",{className:"muted"},"在这台 Mac 上查看消耗、订单和计划红线。启动后会打开置顶看板，切换页面仍可监控。"),
      h("label",{htmlFor:"aw-id"},"广告账户 ID"),
      h("input",{id:"aw-id",value,autoComplete:"off",spellCheck:false,placeholder:"输入数字 ID 或粘贴千川首页链接",onChange:e=>{const v=e.target.value;setValue(accountId(v)|| (v.includes("://") ? "链接无效" : v));}}),
      h("p",{className:value&&!id?"red":"muted"},value&&!id?"请输入 6 到 24 位数字，或包含 aavid 的千川首页链接。":"可从千川首页地址栏复制链接，只提取 aavid。"),
      h("button",{type:"submit",className:"primary",disabled:!id||!owner||!ctx.host?.spawn},"启动监控"),
      h("p",{className:"muted"},"首次启动会下载并校验约 110 MB 的 Electron 运行库。若本机已开独立版，请先退出，避免重复提醒。手机提醒默认关闭。"),
      (!owner || !ctx.host?.spawn || message) && h("p",{role:"status",className:"notice"},!owner?"请先登录 OPCB Work。":!ctx.host?.spawn?"请使用支持本机进程的 Mac 客户端。":message));
  }
  function Board({s}) {
    const d = s.data || {}, a = d.account || {};
    const rank = {red:0, warn:1, ok:2, off:3};
    const plans = [...(d.plans||[])].sort((x,y)=>rank[x.level]-rank[y.level] || y.cost-x.cost);
    const count = plans.filter(p=>p.level==="red").length;
    const status = d.recovering ? "验证后正在核对数据" : d.error === "captcha" ? "等待人工验证，两个看板已暂停" : d.error === "login" ? "请在本机登录千川" : d.error ? (d.error==="plans"?"执行看板":"主面板")+"未更新，已保留上次读数" : d.busy ? "正在读取"+(d.active==="home"?"主面板":"执行看板") : d.plansAt&&d.homeAt?"监控中":"等待读取";
    const usage = a.budget && a.cost != null ? a.cost/a.budget*100 : null;
    const metric = (name,value)=>h("div",{key:name},h("small",null,name),h("b",null,value));
    const notices = [s.message,d.accountAlert,d.shopMissing&&"未读到全店托管，当前只列商品自选。",d.unread>0&&("另有 "+d.unread+" 条计划未读到。")].filter(Boolean);
    return h(R.Fragment,null,
      h("div",{className:"row notice"},
        h("b",{className:d.error?"warn":"ok",role:"status"},"●  "+status),
        h("div",{className:"actions"},
          button("打开千川登录",()=>send("login"),d.error==="login",d.error==="captcha"),
          button(d.error==="captcha"?"显示验证窗口":"立即刷新",()=>send("refresh"),d.error==="captcha",d.busy&&d.error!=="captcha"))),
      notices.map(n=>h("p",{className:"warn",key:n},n)),
      h("section",{className:"overview"},
        h("div",{className:"row muted"},h("span",null,"今日消耗"),h("span",null,"主面板 · "+clock(d.homeAt))),
        h("div",{className:"spend"},money(a.cost)),
        h("div",{className:"track"},h("i",{style:{width:Math.min(100,usage||0)+"%",background:d.accountAlert?"var(--red)":undefined}})),
        h("div",{className:"row muted"},h("span",null,"日预算 "+money(a.budget)),h("span",null,usage==null?"待核对预算":"已用 "+usage.toFixed(1)+"%")),
        h("div",{className:"metrics"},metric("整体支付 ROI",dec(a.roi)),metric("成交金额",money(a.gmv)),metric("成交订单",a.orders??"—"),metric("可用余额",money(a.balance)))),
      h("div",{className:"row list"},h("h2",null,"执行看板"),h("small",null,clock(d.plansAt)+" · "+plans.filter(p=>p.on).length+" 条在投 · ",h("strong",{className:count?"red":""},count+" 条触线"))),
      h("div",{className:"plan labels"},...["计划名称","消耗","订单","ROI / 目标","状态"].map(v=>h("span",{key:v},v))),
      plans.map(p=>h("div",{className:"plan",key:p.id},
        h("div",null,h("strong",null,p.name),h("small",null,p.kind+" · ID "+p.id),
          h("small",{className:"mobile"},money(p.cost)+" · "+p.orders+" 单 · ROI "+dec(p.roi)+" / "+dec(p.target)),
          p.on&&p.why&&h("small",{className:p.level},p.why)),
        h("span",null,money(p.cost)),h("span",null,p.orders),h("span",null,dec(p.roi)+" / "+dec(p.target)),
        h("b",{className:p.level},({red:"触线",warn:"留意",ok:"在投",off:"已关"})[p.level]))),
      !plans.length && h("p",{className:"notice"},d.plansAt?"没有可显示的计划":"尚未读到计划，请确认千川已登录。"),
      h("footer",{className:"muted"},"北京时间 · 执行看板每 5～10 分钟刷新，主面板每 15～20 分钟刷新。提醒规则和手机设置在置顶看板中调整。"));
  }
  function Page() {
    const s = R.useSyncExternalStore(subscribe,()=>state,()=>state);
    return h("div",{className:"aw-root"},h("style",null,styles),h("main",null,
      h("header",{className:"row"},h("div",null,h("h1",null,"投放监控"),h("small",null,s.id?"千川账户 · 尾号 "+s.id.slice(-4)+"  /  只提醒":"巨量千川 · Mac 版")),
        s.id && h("div",{className:"actions"},s.ready && button("显示置顶看板",()=>send("show"),true,s.stopping),button(s.stopping?"正在停止…":"停止监控",stop,false,s.stopping))),
      s.ready?h(Board,{s}):s.stage?h("p",{className:"notice",role:"status"},s.stage):h(Setup,{key:owner,message:s.message})));
  }
  ctx.pages.register({id:"main",title:"投放监控",primary:true,placement:"dock",layout:"workspace",icon:"data:image/svg+xml,"+encodeURIComponent(svg),component:Page});
}
