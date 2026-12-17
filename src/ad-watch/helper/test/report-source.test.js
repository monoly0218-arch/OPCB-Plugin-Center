const test = require("node:test");
const assert = require("node:assert/strict");
const {homeSource,sourceFromScript} = require("../src/report-source");
const page = "https://qianchuan.jinritemai.com/home";
const url = "https://lf3-ad-platform.byteadverts.com/obj/ad-platform/ecom/fe/qc-home/static/js/async/1088.abcd.js";
const frame="1".repeat(19), moduleId="2".repeat(19);
const content = `home:{frameId:"${frame}",moduleIds:{totalCost:"0",dataOverviewUniCost:"${moduleId}"}}`;
const expected=`ecp,${frame},${moduleId},home_cost_uni_prom`;
test("reference follows the homepage uni cost module, never another section",()=>{
  assert.equal(sourceFromScript(content),expected);
  assert.equal(sourceFromScript(content.replace("home:", "other:")), null);
  assert.equal(sourceFromScript(content.replace("dataOverviewUniCost","dataOverviewTotalCost")), null);
  assert.equal(sourceFromScript(content.replace(moduleId,"x")),null);
  assert.equal(sourceFromScript(content.replace("totalCost","other:{} ,totalCost")),null);
});
test("inspect only loaded homepage scripts, without processing external links or queries",async()=>{
  const calls=[];
  const api={sendCommand:async (method,args)=>{
    if (method==="Page.getResourceTree") return {frameTree:{frame:{url:page,id:"f"},
      resources:[url+"?key=test",url.replace("byteadverts.com","example.org"),url].map(url=>({url,type:"Script",contentSize:200}))}};
    calls.push([method,args]);
    return {content:Buffer.from(content).toString("base64"),base64Encoded:true};
  }};
  assert.equal(await homeSource(api),expected);
  assert.deepEqual(calls,[["Page.getResourceContent",{frameId:"f",url}]]);
});
test("missing or unavailable script provides no fabricated reference",async()=>{
  assert.equal(await homeSource({sendCommand:async()=>({frameTree:{frame:{url:page},resources:[]}})}),null);
});
