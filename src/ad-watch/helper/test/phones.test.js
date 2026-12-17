const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),os = require("node:os"),path = require("node:path");
const { Phones } = require("../src/phones");
const { sample } = require("../src/messages");
const storage = {
  isEncryptionAvailable:()=>true,
  encryptString:s=>Buffer.from(s.split("").reverse().join("")),
  decryptString:b=>b.toString().split("").reverse().join("")
};
function fixture(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"opcb-watch-test-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return path.join(dir,"phones.enc");
}
const fake = "ExampleOnly1234";
test("no recipients until individually bound, no key in renderer, disable stops delivery",async t=>{
  const file=fixture(t), config=new Phones(file,storage);
  const calls=[];
  const deliver=async key=>{calls.push(key);return {ok:true}};
  await config.send({alert:sample},deliver);
  assert.deepEqual(calls,[]);
  const result=config.save({id:"slot-2",enabled:true,link:fake});
  assert(result.ok);
  assert(!JSON.stringify(result).includes(fake));
  assert(!fs.readFileSync(file,"utf8").includes(fake));
  const next=new Phones(file,storage);
  assert(!next.save({id:"slot-1",enabled:true,link:fake}).ok);
  await next.send({alert:sample},deliver);
  assert(next.save({id:"slot-2",enabled:false}).ok);
  await next.send({alert:sample,repeat:true},deliver);
  assert.deepEqual(calls,[fake]);
});
test("unavailable or corrupt key storage never falls back to plaintext",t=>{
  const file=fixture(t);
  const locked=new Phones(file,{isEncryptionAvailable:()=>false});
  assert(!locked.save({id:"slot-1",enabled:true,link:fake}).ok);
  assert(!fs.existsSync(file));
  fs.writeFileSync(file,"damaged");
  const unreadable=new Phones(file,storage);
  assert(unreadable.view().error);
  assert(!unreadable.save({id:"slot-1",enabled:true,link:fake}).ok);
  assert.equal(fs.readFileSync(file,"utf8"),"damaged");
});
test("empty names can be saved, renamed and cleared independently of device state",t=>{
  const file=fixture(t), p=new Phones(file,storage);
  assert.deepEqual(p.view().rows.map(r=>r.name),["","",""]);
  assert(p.save({id:"slot-1",name:"  值班甲  "}).ok);
  const clean=new Phones(file,storage);
  assert.equal(clean.view().rows[0].name,"值班甲");
  assert(!clean.view().rows[0].enabled);
  assert(!clean.view().rows[0].bound);
  assert(!clean.save({id:"slot-1",name:"A".repeat(25)}).ok);
  assert(clean.save({id:"slot-1",name:"",link:fake,enabled:true}).ok);
  assert(clean.save({id:"slot-1",name:"值班乙"}).ok);
  assert(clean.save({id:"slot-1",name:""}).ok);
  const saved=new Phones(file,storage).view();
  assert.equal(saved.rows[0].name,"");
  assert(saved.rows[0].enabled && saved.rows[0].bound);
});
test("rc.1 device bindings migrate by fixed order, never use legacy IDs as names",async t=>{
  const file=fixture(t), original=new Phones(file,storage);
  const rows=original.rows.map(({name,...row},i)=>({...row,id:["first","second","third"][i]}));
  rows[1].key=fake;
  rows[1].enabled=true;
  fs.writeFileSync(file,storage.encryptString(JSON.stringify({rows})));
  const p=new Phones(file,storage);
  assert.equal(p.view().error,undefined);
  assert.deepEqual(p.view().rows.map(r=>[r.name,r.enabled]),[["",false],["",true],["",false]]);
  assert(p.save({id:"slot-2",name:"值班"}).ok);
  const next=new Phones(file,storage);
  assert.equal(next.rows[1].key,fake);
  assert.equal(next.rows[1].name,"值班");
  assert(!storage.decryptString(fs.readFileSync(file)).includes("second"));
  const receipts=await next.send({alert:sample},async (key,body)=>{
    assert.equal(key,fake);
    assert(!JSON.stringify(body).includes("值班"));
    return {ok:true};
  });
  assert.equal(receipts[0].name,"收件人 2");
});
