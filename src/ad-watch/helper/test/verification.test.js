const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { verificationState, waitForHuman } = require("../src/verification");
function state(text, widgets) {
  const document = { body: {innerText:text}, readyState:"complete", querySelectorAll: () => widgets };
  return vm.runInNewContext(`(${verificationState})()`, { document, innerHeight:900, innerWidth:1400 });
}
const frame = { tagName:"IFRAME", getBoundingClientRect: () => ({width:320,height:260,left:10,right:330,top:15,bottom:275}), checkVisibility: () => true };
test("hidden captcha with retained size is ignored, visible challenge pauses", () => {
  assert.equal(state("验证成功", [{...frame, checkVisibility: () => false}]), "clear");
  assert.equal(state("验证成功", [frame]), "required");
  assert.equal(state("请完成下列验证后继续", []), "required");
  assert.equal(state("验证通过", [{...frame, tagName:"DIV",innerText:"验证通过"}]), "clear");
});
test("navigation errors and one clear sample cannot mark a challenge complete", async () => {
  let hidden = 0;
  const seq = ["required","clear","unknown","clear","required","clear","clear"];
  const w = {show(){},focus(){},hide(){hidden++},isDestroyed:()=>false};
  await waitForHuman(w, async () => seq.shift(), async () => {});
  assert.equal(hidden, 1); assert.deepEqual(seq, []);
  await assert.rejects(waitForHuman(w, async () => "unknown", async () => {}), /暂无响应/);
  assert.equal(hidden, 1);
});
test("a retained widget waits for the human to request a new normal read", async () => {
  let checks = 0, hidden = 0;
  const w = {show(){},focus(){},hide(){hidden++},isDestroyed:()=>false};
  await waitForHuman(w, async () => "required", async () => { checks++; }, () => checks >= 10);
  assert.equal(checks,10); assert.equal(hidden,1);
});
