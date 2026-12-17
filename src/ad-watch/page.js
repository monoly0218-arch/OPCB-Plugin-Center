export const inject = ["react", "pages", "host", "relay", "artifactStorage"];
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
.aw-root .shops{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:16px 0;border-bottom:1px solid var(--line)}
.aw-root .shops button{max-width:220px;overflow:hidden;text-overflow:ellipsis;background:var(--fill);border-color:transparent;color:var(--low)}
.aw-root .shops button[aria-pressed=true]{background:var(--blue);color:white}
.aw-root .shops .add{width:36px;height:36px;padding:0;font-size:21px;line-height:1;background:var(--paper);border:1px dashed var(--low)}
.aw-root .shops button:not(:disabled):hover{border-color:var(--blue)}
.aw-root .editor{max-width:530px;margin:clamp(24px,6cqw,64px) auto}
.aw-root .editor h2{font-size:22px}
.aw-root .editor label{display:block;margin:20px 0 6px;font-weight:600}
.aw-root .editor input{width:100%;padding:11px 12px}
.aw-root .editor p{margin-top:10px;overflow-wrap:anywhere}
.aw-root .form-actions{margin-top:24px}
.aw-root .setup h2{overflow-wrap:anywhere}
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
const defaults = /* DEFAULT_STORES */[];
const bookDefinition = {name:"watch-stores",type:"opcb.ad-watch.stores",version:1,project:()=>[]};
const homepage = id => "https://qianchuan.jinritemai.com/home?aavid=" + id;
function parseBook(raw) {
  if (raw === undefined) {
    const shops = defaults.map(({name,link}) => ({name,id:accountId(link)}));
    return {version:1,revision:0,shops,selected:shops[0]?.id || ""};
  }
  if (raw?.version !== 1 || !Number.isSafeInteger(raw.revision) || !Array.isArray(raw.shops))
    throw Error("店铺配置无法读取");
  const seen = new Set();
  const shops = raw.shops.map(({id,name})=>{
    if (!id || typeof id !== "string" || accountId(id)!==id || seen.has(id) ||
        typeof name!=="string" || !name.trim() || name.length>32) throw Error("店铺配置不完整");
    seen.add(id);
    return {id,name};
  });
  return {version:1,revision:raw.revision,shops,selected:seen.has(raw.selected)?raw.selected:shops[0]?.id || ""};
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
  let owner = "", state = {}, job, alive = true, book = null, generation = 0;
  let snapshot = {}, saving = false, loadFailed = false, saveError = "";
  function update(next) {
    state = next;
    snapshot = {state,book,saving,loadFailed,saveError,owner};
    for (const f of listeners) f();
  }
  function terminate() {
    const old = job;
    job = null;
    if (old?.proc) void old.proc.kill().catch(()=>{});
  }
  function openStore() {
    const store = ctx.artifactStorage.open(bookDefinition);
    if (store.scope.viewer !== ctx.relay.snapshot().session.viewer) {
      store.close();
      throw Error("身份已切换");
    }
    return store;
  }
  async function loadBook() {
    const round = ++generation;
    terminate();
    owner = viewer();
    book = null;
    saving = loadFailed = false;
    saveError = "";
    update({});
    if (!owner) return;
    let store;
    try {
      store = openStore();
      let raw = await store.preferences.get("shops");
      if (raw === undefined && defaults.length && round === generation && owner === viewer()) {
        // Save once so a later unseeded build keeps the same selection. An
        // explicitly empty list after deletion must not recreate a default.
        await store.preferences.update("shops", current=>{
          if (round !== generation || owner !== viewer()) throw Error("身份已变化");
          return parseBook(current);
        });
        raw = await store.preferences.get("shops");
      }
      if (round === generation && owner === viewer()) book = parseBook(raw);
    } catch {
      if (round === generation) loadFailed = true;
    } finally {
      store?.close();
      if (round === generation) update({});
    }
  }
  ctx.effect(() => {
    alive = true;
    const off = ctx.relay.subscribe(() => { if (owner !== viewer()) void loadBook(); });
    void loadBook();
    return () => { alive = false; ++generation; off(); terminate(); listeners.clear(); };
  });
  // The device profile follows the account ID. Only the name and ID are stored
  // here. Removing a shortcut never erases cookies or per-account settings.
  async function changeBook(shops, selected, launch) {
    if (!book || saving || !alive || !owner || owner !== viewer()) return false;
    const round = generation, before = book;
    const active = job;
    const changed = selected !== before.selected;
    saving = true;
    saveError = "";
    update(state);
    let store;
    try {
      const next = parseBook({version:1,revision:before.revision+1,shops,selected});
      store = openStore();
      await store.preferences.update("shops", value=>{
        if (round !== generation || owner !== viewer() || parseBook(value).revision !== before.revision)
          throw Error("店铺已变化");
        return next;
      });
      if (round !== generation || owner !== viewer()) return false;
      book = next;
      if (changed) {
        job = null; // invalidate every callback before attempting shutdown
        update({stage:"正在切换店铺…"});
        if (active?.proc) {
          const previous = active.proc;
          try {
            if (active.started) await previous.write("stop\n");
            else await previous.kill();
            await previous.exited;
          } catch { await previous.kill().catch(()=>{}); }
        }
      }
      if (round !== generation || owner !== viewer()) return false;
      saving = false;
      update(changed ? {} : state);
      if (launch && selected && !job) void start(selected);
      return true;
    } catch {
      if (round === generation) {
        saving = false;
        saveError = "未能保存。请确认本机存储可用，重新打开插件后再试。";
        update(state);
      }
      return false;
    } finally { store?.close(); }
  }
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
    if (!alive || saving || job || !owner || viewer() !== owner || !id || book?.selected!==id) return;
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
        if (data.type === "ready" && !state.ready) { current.started = true; update({id, ready:true}); send("start"); }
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
  function Editor({shop,close}) {
    const [name,setName] = R.useState(shop?.name || "");
    const [link,setLink] = R.useState(shop ? homepage(shop.id) : "");
    const [confirm,setConfirm] = R.useState(false);
    const id = accountId(link);
    const other = book.shops.filter(v=>v.id!==shop?.id);
    const duplicate = other.find(v=>v.id===id);
    const title = name.trim() || ("店铺 " + id.slice(-4));
    const validation = !id ? "请粘贴含 aavid 的千川链接，或输入 6 到 24 位广告账户 ID。"
      : duplicate ? "该账户已添加为「"+duplicate.name+"」。"
      : other.some(v=>v.name===title) ? "店铺名已使用，请换一个名称。" : "";
    const switching = !!job && book.selected!==id;
    async function submit(e) {
      e.preventDefault();
      if (validation || saving || confirm) return;
      const row = {id,name:title};
      const list = shop ? book.shops.map(v=>v.id===shop.id?row:v) : [...other,row];
      if (await changeBook(list,id,!shop || switching)) close();
    }
    async function remove() {
      const selected = other[0]?.id || "";
      if (await changeBook(other,selected,false)) close();
    }
    return h("form",{className:"editor",onSubmit:submit},
      h("h2",null,shop?"店铺设置":"新增店铺"),
      confirm ? h(R.Fragment,null,
        h("p",{className:"notice"},"从列表中删除「"+shop.name+"」？本店监控会停止。登录资料、红线和手机设置仍保留在本机。"),
        h("div",{className:"actions"},button("取消",()=>setConfirm(false),false,saving),
          button("确认删除",remove,false,saving))) :
      h(R.Fragment,null,
        h("label",{htmlFor:"aw-name"},"店铺名称"),
        h("input",{id:"aw-name",value:name,onChange:e=>setName(e.target.value),maxLength:32,autoComplete:"off",placeholder:"选填，默认使用账户尾号"}),
        h("label",{htmlFor:"aw-id"},"千川首页链接"),
        h("input",{id:"aw-id",value:link,autoComplete:"off",spellCheck:false,
          placeholder:"粘贴含 aavid 的千川首页链接",
          onChange:e=>{
            const v=e.target.value.trim(), normalized=accountId(v);
            setLink(normalized && v.includes("://") ? homepage(normalized) : v);
          }}),
        h("p",{className:link&&validation?"red":"muted",role:"status"},
          link && validation ? validation : id ? "已识别广告账户 · 尾号 "+id.slice(-4)+"，只保存账户 ID 和店铺名。" : "也可直接输入广告账户 ID，无需填写密码。"),
        !book.shops.length && h("p",{className:"muted"},"首次启动会下载并校验约 115 MB 的运行库。"),
        h("p",{className:"muted"},switching?"切换会停止当前店铺的监控，新店使用自己的登录资料、红线和提醒。":"每个广告账户单独保存登录资料、红线和手机提醒。"),
        h("div",{className:"row form-actions"},
          shop ? h("button",{type:"button",className:"red",disabled:saving,onClick:()=>setConfirm(true)},"删除店铺") : h("span"),
          h("div",{className:"actions"},book.shops.length>0 && button("取消",close,false,saving),
            h("button",{className:"primary",type:"submit",disabled:!!validation||saving},
              saving?"保存中…":shop?(switching?"保存并切换":"保存"):(switching?"添加并切换":"添加并启动"))))));
  }
  function Setup({shop,message}) {
    return h("section",{className:"setup"},
      h("h2",null,shop.name),
      h("p",{className:"muted"},"广告账户尾号 "+shop.id.slice(-4)+" · 仅监控当前店铺，切换后原店停止刷新和提醒。"),
      button("启动监控",()=>start(shop.id),true,saving||!ctx.host?.spawn),
      h("p",{className:"muted"},"首次启动下载约 115 MB 运行库。若独立版正在运行，请先退出，避免重复提醒。"),
      (message||!ctx.host?.spawn) && h("p",{role:"status",className:"notice"},message||"请使用支持本机进程的 Mac 客户端。"));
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
      h("footer",{className:"muted"},"只监控当前店铺，切店后原店停止刷新和提醒。北京时间 · 执行看板每 5～10 分钟刷新，主面板每 15～20 分钟刷新。提醒规则和手机设置在置顶看板中调整。"));
  }
  function Page() {
    const view = R.useSyncExternalStore(subscribe,()=>snapshot,()=>snapshot);
    return h("div",{className:"aw-root"},h("style",null,styles),
      h("main",null,h(Workspace,{key:view.owner,view})));
  }
  function Workspace({view}) {
    const [editing,setEditing] = R.useState("");
    const {state:s,book:list,owner:identity,saving:locked,loadFailed:failed,saveError:error} = view;
    if (!list) return h("div",{className:"notice",role:"status"},!identity?"请先登录 OPCB Work。":failed?
      h("div",{className:"row"},"店铺列表未加载，原配置已保留。",button("重试",loadBook)):"正在读取本机店铺…");
    const shop = list.shops.find(v=>v.id===list.selected);
    const close = ()=>setEditing("");
    const open = mode=>{saveError="";update(state);setEditing(mode)};
    return h(R.Fragment,null,
      h("header",{className:"row"},h("div",null,h("h1",null,"投放监控"),
        h("small",null,shop?"千川账户 · 尾号 "+shop.id.slice(-4)+"  /  只提醒":"巨量千川 · Mac 版")),
        h("div",{className:"actions"},
          shop && button("店铺设置",()=>open("edit"),false,locked||!!editing||s.stopping),
          s.ready && button("显示置顶看板",()=>send("show"),true,locked||s.stopping),
          s.id && button(s.stopping?"正在停止…":"停止监控",stop,false,locked||s.stopping))),
      h("nav",{className:"shops","aria-label":"店铺切换"},
        list.shops.map(v=>h("button",{key:v.id,type:"button",title:v.name+" · "+v.id.slice(-4),
          "aria-pressed":v.id===list.selected,disabled:locked||s.stopping||!!editing,
          onClick:()=>{close();if (v.id!==list.selected) void changeBook(list.shops,v.id,!!job);}},
          v.name)),
        h("button",{type:"button",className:"add","aria-label":"新增店铺",title:"新增店铺",disabled:locked||s.stopping||!!editing,onClick:()=>open("add")},"＋")),
      error && h("p",{role:"alert",className:"notice red"},error),
      editing || !shop ? h(Editor,{key:editing+"-"+list.selected,shop:editing==="edit"?shop:null,close}) :
      s.ready ? h(Board,{s}) : s.stage ? h("p",{className:"notice",role:"status"},s.stage) : h(Setup,{shop,message:s.message}));
  }
  ctx.pages.register({id:"main",title:"投放监控",primary:true,placement:"dock",layout:"workspace",icon:"data:image/svg+xml,"+encodeURIComponent(svg),component:Page});
}
