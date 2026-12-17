// This panel lives outside the ticking dashboard so a refresh cannot erase a draft.
const phonePanel = (() => {
  const panel = document.getElementById("phones");
  const find = selector => panel.querySelector(selector);
  let data, editing, busy = false;
  const label = p => p.name || ("收件人 " + (data.rows.indexOf(p) + 1));
  function sync(show, phones) {
    panel.hidden = !show;
    if (!show) { editing = null; data = null; panel.replaceChildren(); return; }
    if (!data) { data = phones; draw(); }
  }
  function draw() {
    if (data.error) { panel.textContent = data.error; return; }
    const count = data.rows.filter(p => p.enabled).length;
    const rows = data.rows.map(p => {
      const state = p.enabled ? "已开启" : p.bound ? "已关闭" : "未绑定";
      return `<div class="person">
        <button data-action="edit" data-id="${p.id}" aria-expanded="${editing === p.id}">
          <b></b><small class="${p.enabled ? "active" : ""}">${state} · ${messages.formats[p.format]}</small>
          <span class="edit">${editing === p.id ? "收起" : p.bound ? "编辑" : "绑定"}</span>
        </button>
        <button class="sw ${p.enabled ? "on" : ""}" data-action="toggle" data-id="${p.id}" role="switch" aria-checked="${p.enabled}"></button>
      </div>`;
    }).join("");
    panel.innerHTML = `<h2>手机提醒<span>${count ? count + " 台已开启" : "全部关闭"}</span></h2>
      <div class="card">${rows}
      <div id="editor"></div>
      <div role="status" aria-live="polite"></div>
      ${editing ? "" : '<p class="hint">触发红线立即通知。每人可单独设置文案、未处理连响和监控异常提醒。</p>'}</div>`;
    panel.querySelectorAll(".person").forEach((row, i) => {
      const title = label(data.rows[i]);
      row.querySelector("b").textContent = title;
      row.querySelector("b").title = title;
      row.querySelector("[data-action=toggle]").setAttribute("aria-label", title + "的手机提醒");
    });
    if (editing) editor(data.rows.find(p => p.id === editing));
  }
  function feedback(text, error = false) {
    const info = find("[role=status]");
    if (!info) return;
    info.className = error ? "error" : "";
    info.textContent = text;
  }
  function editor(p) {
    const box = find("#editor");
    box.className = "editor";
    box.innerHTML = `<label class="line"><span>姓名</span>
        <input id="recipientName" type="text" maxlength="24" autocomplete="off" placeholder="选填，仅保存在本机"></label>
      <label class="line"><span>手机</span>
      <input type="password" autocomplete="off" spellcheck="false" placeholder="${p.bound ? "已绑定，填新 Key 可替换" : "Bark 设备 Key 或链接"}"></label>
      <label class="line brand"><span>通知图标</span><img src="opcb.png" alt="">
        <select id="icon"><option value="opcb">OPCB</option><option value="bark">Bark 默认</option></select></label>
      <label class="line"><span>点击打开</span><select id="target">
        <option value="bark">Bark</option>
        <option value="new">粘贴 OPCB Work 链接…</option>
      </select></label>
      <label class="line" id="urlLine" hidden><span>会话链接</span>
        <input type="text" id="channelLink" autocomplete="off" spellcheck="false" placeholder="粘贴会话或其中一条消息的链接"></label>
      <label class="line"><span>红线文案</span><select id="format">${Object.entries(messages.formats).map(([k,v]) => '<option value="'+k+'">'+v+'</option>').join("")}</select></label>
      <div id="custom"><textarea aria-label="自定义文案" rows="2" maxlength="200"></textarea>
      <div class="tokens">${messages.tokens.map(t => '<button type="button" class="lk" data-action="insert">'+t+'</button>').join("")}</div></div>
      <div class="preview"><small>预览 · 模拟数据</small><div id="example"></div></div>
      <div class="opts"><label><input id="repeat" type="checkbox">1 分钟未处理连响</label>
      <label title="需要验证、登录过期或长时间未更新"><input id="health" type="checkbox">监控异常提醒</label></div>
      <div class="foot">${p.enabled ? '<button class="lk" data-action="test">测试此设备</button>' : ""}
      <button data-action="cancel">取消</button><button class="primary" data-action="save">保存</button></div>`;
    find("#recipientName").value = p.name;
    const syncSaveCaption = () => {
      const binding = !p.bound && !!find("[type=password]").value.trim();
      find("[data-action=save]").textContent = binding ? "绑定并开启" : "保存";
    };
    find("[type=password]").addEventListener("input", syncSaveCaption);
    find("#icon").value = p.opcbIcon ? "opcb" : "bark";
    if (p.destination) {
      const name = p.destinationName || "会话 " + p.destination.slice(-8);
      const opt = new Option("OPCB Work · " + name, "saved", true, true);
      opt.title = p.destination;
      find("#target").add(opt, 0);
      find("#target").value = "saved";
    }
    find("#format").value = p.format;
    find("textarea").value = p.template;
    find("#repeat").checked = p.repeat;
    find("#health").checked = p.health;
    preview();
  }
  function draft() {
    return { format: find("#format").value, template: find("textarea").value.trim() };
  }
  function preview() {
    find(".brand img").hidden = find("#icon").value !== "opcb";
    find("#urlLine").hidden = find("#target").value !== "new";
    const d = draft();
    find("#custom").hidden = d.format !== "custom";
    find("#example").textContent = messages.validate(d) || messages.formatAlert(d, messages.sample);
  }
  panel.addEventListener("input", () => {
    if (!editing) return;
    if (find("[data-action=test]")) find("[data-action=test]").disabled = true;
    feedback("");
    preview();
  });
  panel.addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b || busy) return;
    const { action, id } = b.dataset;
    const p = data.rows.find(p => p.id === (id || editing));
    if (action === "insert") {
      const t = find("textarea");
      t.setRangeText(b.textContent, t.selectionStart, t.selectionEnd, "end");
      t.dispatchEvent(new Event("input", { bubbles:true }));
      t.focus(); return;
    }
    if (action === "edit" || action === "cancel" || (action === "toggle" && !p.bound)) {
      editing = action === "cancel" || (action === "edit" && editing === id) ? null : id;
      draw();
      if (editing) find(p.name ? "[type=password]" : "#recipientName").focus({ preventScroll:true });
      return;
    }
    if (editing && action === "toggle") {
      feedback("请先保存或取消当前编辑", true); return;
    }
    let payload;
    if (action === "toggle") payload = { id, enabled: !p.enabled };
    if (action === "save") payload = {
      id: editing, name: find("#recipientName").value, ...draft(), link: find("[type=password]").value,
      opcbIcon: find("#icon").value === "opcb",
      destination: find("#target").value === "new" ? find("#channelLink").value.trim() || null :
        find("#target").value === "saved" ? p.destination : "",
      enabled: p.enabled || (!p.bound && !!find("[type=password]").value.trim()), health: find("#health").checked, repeat: find("#repeat").checked
    };
    busy = true;
    try {
      if (action === "test") {
        feedback("正在向" + label(p) + "发送模拟提醒…");
        const result = await api.do("barktest", { id: p.id });
        if (data) feedback(label(p) + " · " + result.msg, !result.ok);
      } else if (payload) {
        const result = await api.do("phoneSave", payload);
        if (!data) return;
        if (!result.ok) { feedback(result.msg, true); return; }
        data = result.phones;
        editing = null;
        draw();
        feedback("已保存收件人设置");
      }
    } catch { feedback("操作失败，请重试", true); }
    finally { busy = false; }
  });
  return { sync };
})();
