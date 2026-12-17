// Offline A -> B -> A -> B with actual Electron profile partitions and a fake
// phone codec. Never load a remote page, read real credentials or send alerts.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const cp = require("node:child_process"), assert = require("node:assert/strict");
if (!process.versions.electron) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"ad-watch-isolation-"));
  const [runtime, artifact]=process.argv.slice(2);
  const pack = JSON.parse(fs.readFileSync(artifact));
  const payload = pack.code.match(/const payload = "([a-zA-Z0-9+/=]+)"/)[1];
  const file=path.join(root,"helper.zip");
  fs.writeFileSync(file,Buffer.from(payload,"base64"));
  cp.execFileSync("/usr/bin/ditto",["-x","-k",file,path.join(root,"helper")]);
  const results=[];
  for (const step of [0,1,2,3,4]) {
    const id = step%2 ? "23456789" : "12345678";
    fs.writeFileSync(path.join(root,"identity"),(step===4?"b":"a").repeat(64)+"\n"+id+"\n");
    const child=cp.spawnSync(runtime,[__filename,root,String(step)],{timeout:20000,encoding:"utf8"});
    assert.equal(child.status,0,child.stderr || "timeout");
    results.push(JSON.parse(child.stdout.trim()));
  }
  assert.notEqual(results[0].profile,results[1].profile);
  assert.notEqual(results[0].profile,results[4].profile);
  assert.deepEqual(results.slice(2,4),results.slice(0,2));
  console.log("PASS A/B/A/B: independent persistent session paths, spend rules, sound, and phone binding switches");
  console.log("PASS same account under second viewer: different session and fresh settings");
  fs.rmSync(root,{recursive:true,force:true});
} else {
  const {app,BrowserWindow,session} = require("electron");
  const root=process.argv[2], step=Number(process.argv[3]);
  const load=n=>require(path.join(root,"helper/src",n));
  app.setPath("appData",root);
  global.fetch = async()=>{throw Error("no network")};
  load("reader").Reader.prototype.page = async()=>{throw Error("no network")};
  const {Phones} = load("phones");
  const fixtureCodec={isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(s),decryptString:b=>b.toString()};
  load("phones").Phones=class extends Phones{
    constructor(file) { super(file,fixtureCodec); }
    send() {throw Error("no push")}
  };
  const {PassThrough} = require("node:stream");
  Object.defineProperty(process,"stdin",{value:new PassThrough()});
  app.on("browser-window-created",(_,win)=>{
    win.setAlwaysOnTop=win.setVisibleOnAllWorkspaces=()=>{};
  });
  const output=process.stdout.write.bind(process.stdout);
  process.stdout.write = text=>{
    if (text.includes('"type":"ready"')) inspect().catch(err=>{console.error(err);app.exit(1)});
    return true;
  };
  load("main");
  async function inspect() {
    const normal=step%2===0;
    const profile=session.fromPartition("persist:qianchuan").getStoragePath();
    assert(profile.startsWith(app.getPath("sessionData")+path.sep));
    const api=cmd=>BrowserWindow.getAllWindows()[0].webContents.executeJavaScript(cmd);
    const initial=await api('api.do("state")');
    if (step<2 || step===4) {
      assert.equal(initial.cfg.rules.noOrderSpend,35);
      assert(initial.phones.rows.every(p=>!p.bound&&!p.enabled));
    }
    if (step < 2) {
      await api('api.do("cfg",{sound:'+normal+',rules:{noOrderSpend:'+(normal?43:78)+'}})');
      const r=await api('api.do("phoneSave",{id:"slot-1",enabled:'+normal+',link:"FakeOfflineDevice"})');
      assert(r.ok);
    }
    const s=await api('api.do("state")');
    if (step!==4) {
      assert.equal(s.cfg.rules.noOrderSpend,normal?43:78);
      assert.equal(s.cfg.sound,normal);
      assert.equal(s.phones.rows[0].enabled,normal);
      assert(s.phones.rows[0].bound);
    }
    output(JSON.stringify({profile,threshold:s.cfg.rules.noOrderSpend,sound:s.cfg.sound,phone:s.phones.rows[0].enabled}),()=>app.exit(0));
  }
}
