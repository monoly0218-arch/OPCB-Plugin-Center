// Runs inside the page. A hidden widget can retain its full layout size after success.
function verificationState() {
  if (!document.body || document.readyState === "loading") return "unknown";
  const text = document.body.innerText || "";
  const prompt = /请完成下列验证后继续|拖动滑块完成验证|请拖动.*滑块|请依次点击图中/;
  const success = /验证成功|验证通过|校验成功/;
  const widgets = document.querySelectorAll('iframe[src*="captcha"],iframe[src*="verifycenter"],[id*="captcha"],[class*="captcha"]');
  for (const el of widgets) {
    const r = el.getBoundingClientRect();
    if (r.width <= 150 || r.height <= 100 || r.bottom <= 0 || r.right <= 0 ||
        r.top >= innerHeight || r.left >= innerWidth ||
        !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (el.tagName === "IFRAME" || !success.test(el.innerText || "")) return "required";
  }
  if (prompt.test(text) && !success.test(text)) return "required";
  return "clear";
}

async function waitForHuman(w, probe, sleep, confirmed = () => false) {
  if (w.isDestroyed()) throw Error("验证窗口已关闭，请重新刷新");
  w.show();
  w.focus();
  let clear = 0, unknown = 0;
  while (!w.isDestroyed()) {
    const state = await probe();
    clear = state === "clear" ? clear + 1 : 0;
    unknown = state === "unknown" ? unknown + 1 : 0;
    if (unknown >= 15) throw Error("验证页暂无响应，请检查千川后重试");
    // An embedded frame may stay visible after the operator sees success.
    // Their explicit retry only requests a normal read, never marks verification as passed.
    if ((clear >= 2 || confirmed()) && !w.isDestroyed()) {
      w.hide();
      return;
    }
    await sleep(1500);
  }
  throw Error("验证窗口已关闭，请重新刷新");
}
module.exports = { verificationState, waitForHuman };
