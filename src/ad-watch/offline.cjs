// Exercise the packed code with a simulated desktop host and the actual companion UI.
// The two page readers and delivery network are disabled for this test.
const {app,BrowserWindow,session} = require("electron");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const assert = require("node:assert/strict");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"watch-fixture-"));
const dest = path.resolve(process.argv[3]);
const pack = JSON.parse(fs.readFileSync(process.argv[2]));
const entry = pack.code.match(/const payload = "([a-zA-Z0-9+/=]+)"/)[1];
const zip = path.join(tmp,"helper.zip");
fs.writeFileSync(zip,Buffer.from(entry,"base64"));
require("node:child_process").execFileSync("/usr/bin/ditto",["-x","-k",zip,path.join(tmp,"helper")]);
fs.writeFileSync(path.join(tmp,"identity"),"a".repeat(64)+"\n12345678\n");
app.setPath("appData",tmp);
app.whenReady().then(()=>session.defaultSession.webRequest.onBeforeRequest({urls:["http://*/*","https://*/*"]},(_,done)=>done({cancel:true})));
app.on("browser-window-created",(_,w)=>{
  w.showInactive = w.flashFrame = w.moveTop = w.setAlwaysOnTop = w.setVisibleOnAllWorkspaces = ()=>{};
});
global.fetch=()=>{throw Error("no network")};
const load = f=> require(path.join(tmp,"helper/src",f));
const {Reader} = load("reader");
const {Phones} = load("phones");
// Use a fixture codec for UI tests so the test never opens the macOS keychain.
const savePhones = Phones.prototype.save;
Phones.prototype.save = function(x) {
  this.storage = {isEncryptionAvailable:()=>true,encryptString:text=>Buffer.from(text)};
  return savePhones.call(this,x);
};
const {Monitor} = load("monitor");
Phones.prototype.send = async function(){assert(!this.rows.some(r=>r.enabled));return []};
Reader.prototype.page = async()=>{throw Error("unexpected browser")};
let reads=0, home=0, monitor;
const original = Monitor.prototype.tick;
Monitor.prototype.tick = function(...args) {monitor=this;return original.apply(this,args)};
Reader.prototype.readPlans = async()=> {
  if (++reads===2) throw Object.assign(Error("验证"),{captcha:true,w:{isDestroyed:()=>false,show(){}}});
  return {plans:[
    {id:"10000000001",name:"通勤系列 · 商品自选",kind:"自选",cost:168.2,orders:8,gmv:530,roi:3.15,target:2.5,on:true},
    {id:"10000000002",name:"新品测试 · 帆布收纳袋",kind:"自选",cost:46.5,orders:0,gmv:0,roi:0,target:2.2,on:true},
    {id:"10000000003",name:"日常推广 · 全店托管",kind:"托管",cost:112.1,orders:4,gmv:302.8,roi:2.7,target:2.4,on:true}
  ],budget:800,balance:1580.3,unread:0};
};
Reader.prototype.readHome=async()=>{home++;return {cost:326.8,roi:2.55,gmv:832.8,orders:12}};
const verification = Promise.withResolvers();
Reader.prototype.waitHuman=()=>verification.promise;
const events = [];
const stream = process.stdout.write.bind(process.stdout);
process.stdout.write = (data,...args)=>{
  if (typeof data==="string" && data.startsWith("ADWATCH ")) {events.push(data);return true}
  return stream(data,...args);
};
const pause = ms=>new Promise(r=>setTimeout(r,ms));
async function until(f) {
  for(let i=0;i<100;i++){if (await f()) return;await pause(35)}
  throw Error("fixture timeout: "+String(f));
}
const fixture = `
  import * as react from "react";
  import {createRoot} from "react-dom/client";
  ${pack.code}
  const writes=window.writes=[];
  const id = "a".repeat(64);
  let current = id;
  const ctx = {react, relay:{
    snapshot:()=>({status:"ready",session:{viewer:current}}),
    subscribe:fn=>{window.change=()=>{current="b".repeat(64);fn()};return ()=>{}}},
    pages:{register:p=>{window.page=p;createRoot(document.querySelector("#app")).render(react.createElement(p.component))}},
    host:{spawn:async(id,o)=>{window.out=o.onStdout;return {exited:new Promise(()=>{}),write:async s=>writes.push(s),kill:async()=>{window.killed=true}}}},
    effect:fn=>{window.dispose=fn()}};
  apply(ctx);
  window.fill=value=>{
    const input=document.querySelector("input");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,value);
    input.dispatchEvent(new Event("input",{bubbles:true}));
  };
`;

const {PassThrough} = require("node:stream");
const fromHost = new PassThrough();
Object.defineProperty(process,"stdin",{value:fromHost});
load("main");
async function run() {
  await until(()=>events.length);
  const win=BrowserWindow.getAllWindows()[0];
  const ui=code=>win.webContents.executeJavaScript(code);
  const state=await ui('api.do("state")');
  assert.equal(state.phones.rows.length,3);
  assert(state.phones.rows.every(p=>!p.bound && !p.enabled));
  assert.equal(await ui('api.do("switch",{id:"10000000001",on:false})'),undefined);
  await ui('api.do("cfg",{sound:false})');
  fs.writeFileSync(path.join(tmp,"index.html"),'<!doctype html><meta charset="utf-8"><style>html,body,#app{height:100%;margin:0}</style><div id="app"></div><script src="./fixture.js"></script>');
  require("esbuild").buildSync({stdin:{contents:fixture,resolveDir:__dirname},bundle:true,define:{"process.env.NODE_ENV":'"production"'},outfile:path.join(tmp,"fixture.js")});
  const page=new BrowserWindow({width:980,height:880,frame:false,show:false,webPreferences:{backgroundThrottling:false}});
  page.webContents.on("console-message",e=>{if(e.level==="error") console.error(e.message.slice(0,250))});
  await page.loadFile(path.join(tmp,"index.html"));
  const js=code=>page.webContents.executeJavaScript(code);
  const snap=async name=>{await pause(135);const shot=await page.webContents.capturePage();fs.writeFileSync(path.join(dest,name+".png"),shot.toPNG())};
  await until(()=>js('!!document.querySelector("input")'));
  assert.equal(await js('page.placement'),"dock");
  await snap("setup");
  await js('fill("https://example.invalid/?aavid=12345678")');
  assert(await js('document.querySelector("button").disabled'));
  await js('fill("https://qianchuan.jinritemai.com/home?aavid=12345678&extra=ignore")');
  await js('document.querySelector("button").click()');
  await until(()=>js('writes.length===1'));
  assert(await js('writes[0].endsWith("12345678\\n")&&!writes[0].includes("extra=ignore")'));
  async function deliver(){
    const wire=events.splice(0).join("");
    assert(!/phones|cookie|device_key|cfg|destination|viewer/.test(wire));
    await js('out('+JSON.stringify(wire.slice(0,11))+');out('+JSON.stringify(wire.slice(11))+')');
  }
  await deliver();
  assert.equal(await js('writes[1]'),"start\n");
  fromHost.write("start\n");
  await until(()=>home===1 && !monitor.active);
  await deliver();
  await until(()=>js('document.body.innerText.includes("326.80")'));
  assert(await js('document.querySelector(".plan:not(.labels)").innerText.includes("新品测试")'));
  assert(await ui('document.body.innerText.includes("红线告警")'));
  assert(!await ui('!!document.querySelector("[data-a=switch]")'));
  await snap("board");
  await ui('document.querySelector("#bS").click()');
  await ui('document.querySelector("[data-action=edit]").click()');
  assert(await ui('!!document.querySelector("input[type=password]")'));
  assert.equal(await ui('document.querySelector("#recipientName").value'),"");
  await ui('document.querySelector("#phones").scrollIntoView({block:"start"})');
  await pause(140);
  fs.writeFileSync(path.join(dest,"recipients.png"),(await win.webContents.capturePage()).toPNG());
  for (const name of ["<i>示例</i>", ""]) {
    await ui('document.querySelector("#recipientName").value='+JSON.stringify(name));
    await ui('document.querySelector("[data-action=save]").click()');
    await until(()=>ui('!document.querySelector("#recipientName")'));
    assert.equal(await ui('document.querySelector(".person b").textContent'),name || "收件人 1");
    assert.equal(await ui('document.querySelector(".person b").childElementCount'),0);
    assert.equal((await ui('api.do("state")')).phones.rows[0].name,name);
    assert((await ui('api.do("state")')).phones.rows.every(p=>!p.enabled && !p.bound));
    if (name) await ui('document.querySelector("[data-action=edit]").click()');
  }
  await ui('document.querySelector("#bS").click()');
  page.setSize(400,780);
  await pause(170);
  assert(await js('document.querySelector(".aw-root").scrollWidth<=400'));
  await snap("compact");
  await js('Array.from(document.querySelectorAll("button")).find(b=>b.innerText==="立即刷新").click()');
  assert.equal(await js('writes.at(-1)'),"refresh\n");
  fromHost.write("refresh\n");
  await until(()=>monitor.challenge);
  await deliver();
  assert(await js('document.body.innerText.includes("等待人工验证")'));
  verification.resolve();
  await until(()=>home===2 && !monitor.active);
  await deliver();
  assert(await js('document.body.innerText.includes("监控中")'));
  await js("change()");
  assert(await js('killed&&!document.body.innerText.includes("326.80")'));
  await js("dispose()");
  console.log("PASS packed page: input, IPC, independent reads, alerts, compact layout, manual challenge, recovery, account change");
}
run().then(()=>app.exit(0)).catch(e=>{console.error(e);app.exit(1)});
