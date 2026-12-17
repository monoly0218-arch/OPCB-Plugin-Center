const test = require("node:test");
const assert = require("node:assert/strict");
const { Monitor, interval } = require("../src/monitor");
function setup(t, overrides = {}) {
  let now = 1000000;
  const calls = [], results = [], notes = [];
  const m = new Monitor({
    now: () => now, random: () => 0, read: async b => calls.push(b),
    accept: b => results.push(b), note: msg => notes.push(msg),
    changed() {}, notify() {}, verify() {}, ...overrides
  });
  t.after(() => clearTimeout(m.timer));
  return { m, calls, results, notes, advance: min => now += min * 60000 };
}
test("random ranges include both endpoints, each board draws again", async t => {
  for (const [board, min, max] of [["plans",5,10], ["home",15,20]]) {
    assert.equal(interval(board, () => 0), min * 60000);
    assert.equal(interval(board, () => 0.9999999), max * 60000);
  }
  let n = 0;
  const { m, advance } = setup(t, { random: () => [0, 0.3, 0.99999][n++] });
  await m.tick(); await m.tick();
  advance(5); await m.tick();
  assert.equal(m.due.plans - m.now(), 600000);
  assert.equal(n, 3);
});
test("independent clocks, no early refresh, no replay after waking", async t => {
  const { m, calls, advance } = setup(t);
  await m.tick(); await m.tick();
  const home = m.due.home;
  advance(4); await m.tick(); assert.equal(m.due.plans - m.now(), 60000);
  advance(1); await m.tick(); assert.equal(m.due.home, home);
  advance(6); await m.tick(); advance(4); await m.tick();
  assert.deepEqual(calls, ["plans", "home", "plans", "plans", "home"]);
  advance(90); await m.tick(); await m.tick(); await m.tick();
  assert.deepEqual(calls.slice(5), ["plans", "home"]);
});
test("one paused verification, no repeated reads, immediate single recovery", async t => {
  const gate = Promise.withResolvers();
  let focus = 0, reads = 0;
  const w = { isDestroyed: () => false, show: () => focus++ };
  const { m, results, notes, advance } = setup(t, {
    read: async () => { if (++reads === 1) throw Object.assign(Error("verify"), { captcha:true, w }); },
    verify: () => gate.promise
  });
  const job = m.tick();
  await Promise.resolve();
  assert.equal(m.state().err.captcha, true);
  advance(20);
  await Promise.all([m.tick(true), m.tick(true)]);
  assert.equal(focus, 2); assert.equal(reads, 1); assert.equal(m.state().next, null);
  gate.resolve(); await job;
  assert.equal(reads, 2); assert.equal(m.state().err, null);
  assert.deepEqual(results, ["plans"]);
  assert.equal(notes.filter(msg => msg.includes("继续监控")).length, 1);
  await m.tick(); assert.deepEqual(results, ["plans", "home"]);
});
test("failed read after human check does not declare recovery, other board can update", async t => {
  let n = 0;
  const { m, notes, results } = setup(t, {
    read: async () => {
      if (++n === 1) throw Object.assign(Error("verify"), { captcha:true });
      if (n === 2) throw Error("no data");
    }
  });
  await m.tick(); await m.tick();
  assert.equal(m.state().err.msg, "no data");
  assert.deepEqual(results, ["home"]);
  assert.ok(!notes.some(msg => msg.includes("继续监控")));
  await m.tick(true);
  assert.equal(m.state().err, null);
  assert.deepEqual(results, ["home","plans"]);
});
test("lost verification window always releases lock and timer", async t => {
  const { m } = setup(t, {
    read: async () => { throw Object.assign(Error("verify"), { captcha:true }); },
    verify: async () => { throw Error("closed"); }
  });
  await m.tick();
  assert.equal(m.state().busy, false); assert.equal(m.state().err.msg, "closed");
  assert.ok(m.timer);
});
test("explicit human retry on a stuck widget is guarded and cannot claim success", async t => {
  let reads = 0;
  const { m, notes, advance } = setup(t, {
    read: async () => {
      if (++reads === 1) throw Object.assign(Error("verify"), { captcha:true });
      throw Error("still not available");
    },
    verify: async (_, confirmed) => {
      m.retryAfterHuman(); assert.ok(!confirmed());
      advance(0.25);
      m.retryAfterHuman(); m.retryAfterHuman(); assert.ok(confirmed());
    }
  });
  await m.tick();
  assert.equal(reads,2); assert.equal(m.state().err.msg,"still not available");
  assert.ok(!notes.some(msg => msg.includes("继续监控")));
});
