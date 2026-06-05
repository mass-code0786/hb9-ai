/* global document, fetch, URL */
(function () {
  var script = document.currentScript;
  var org = script && script.getAttribute("data-org");
  if (!org) return;

  var apiBase = new URL(script.src).origin;
  var state = { config: null, conversationId: null, open: false };

  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === "text") node.textContent = attrs[key];
      else if (key === "html") node.innerHTML = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  function addMessage(body, role, text) {
    var bubble = el("div", { text: text });
    bubble.style.cssText = "max-width:85%;margin:8px 0;padding:10px 12px;border-radius:14px;font:14px Arial;line-height:1.35;";
    if (role === "visitor") {
      bubble.style.marginLeft = "auto";
      bubble.style.background = state.config.widget.brandColor;
      bubble.style.color = "#111827";
    } else {
      bubble.style.background = "#f1f5f9";
      bubble.style.color = "#0f172a";
    }
    body.appendChild(bubble);
    body.scrollTop = body.scrollHeight;
  }

  function render() {
    var color = state.config.widget.brandColor;
    var right = state.config.widget.position === "bottom_right";
    var root = el("div");
    root.style.cssText = "position:fixed;z-index:2147483647;bottom:18px;" + (right ? "right:18px;" : "left:18px;");

    var panel = el("div");
    panel.style.cssText = "display:none;width:340px;max-width:calc(100vw - 36px);height:520px;max-height:calc(100vh - 96px);background:white;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 20px 60px rgba(15,23,42,.24);overflow:hidden;";

    var header = el("div", { text: state.config.organization.name });
    header.style.cssText = "background:" + color + ";color:#111827;padding:14px 16px;font:bold 15px Arial;";
    var body = el("div");
    body.style.cssText = "height:270px;overflow:auto;padding:12px;background:#fff;";
    var form = el("form");
    form.style.cssText = "border-top:1px solid #e2e8f0;padding:10px;";
    var input = el("input", { placeholder: "Type your message..." });
    input.style.cssText = "width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:10px;font:14px Arial;";
    form.appendChild(input);

    var leadForm = el("form");
    leadForm.style.cssText = "border-top:1px solid #e2e8f0;padding:10px;display:grid;gap:8px;";
    leadForm.appendChild(el("input", { name: "name", placeholder: "Name" }));
    leadForm.appendChild(el("input", { name: "phone", placeholder: "Phone" }));
    leadForm.appendChild(el("input", { name: "email", placeholder: "Email optional" }));
    var label = el("label");
    label.style.cssText = "display:flex;gap:8px;align-items:flex-start;font:12px Arial;color:#475569;";
    var consent = el("input", { type: "checkbox", name: "consent" });
    label.appendChild(consent);
    label.appendChild(document.createTextNode("I agree to receive a call from this business."));
    leadForm.appendChild(label);
    var leadBtn = el("button", { type: "submit", text: "Submit" });
    leadBtn.style.cssText = "border:0;border-radius:12px;background:" + color + ";padding:10px;font:bold 13px Arial;color:#111827;cursor:pointer;";
    leadForm.appendChild(leadBtn);
    Array.prototype.forEach.call(leadForm.querySelectorAll("input[name]"), function (node) {
      node.style.cssText = "width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:9px;font:13px Arial;";
    });

    panel.appendChild(header);
    panel.appendChild(body);
    panel.appendChild(form);
    panel.appendChild(leadForm);

    var toggle = el("button", { text: "Chat" });
    toggle.style.cssText = "margin-top:10px;border:0;border-radius:999px;background:" + color + ";padding:14px 18px;font:bold 14px Arial;color:#111827;box-shadow:0 10px 30px rgba(15,23,42,.22);cursor:pointer;float:" + (right ? "right" : "left") + ";";
    root.appendChild(panel);
    root.appendChild(toggle);
    document.body.appendChild(root);

    addMessage(body, "assistant", state.config.widget.welcomeMessage);

    toggle.onclick = function () {
      state.open = !state.open;
      panel.style.display = state.open ? "block" : "none";
    };

    form.onsubmit = function (event) {
      event.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      input.value = "";
      addMessage(body, "visitor", text);
      fetch(apiBase + "/api/chat-widget/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationSlug: org, conversationId: state.conversationId, message: text })
      }).then(function (res) { return res.json(); }).then(function (data) {
        state.conversationId = data.conversationId || state.conversationId;
        addMessage(body, "assistant", data.reply || "Thanks. Please share your details below.");
      }).catch(function () {
        addMessage(body, "assistant", "Unable to send right now. Please try again.");
      });
    };

    leadForm.onsubmit = function (event) {
      event.preventDefault();
      if (!state.conversationId) {
        addMessage(body, "assistant", "Please send one chat message first.");
        return;
      }
      var payload = {
        organizationSlug: org,
        conversationId: state.conversationId,
        name: leadForm.name.value.trim(),
        phone: leadForm.phone.value.trim(),
        email: leadForm.email.value.trim(),
        consentGiven: Boolean(leadForm.consent.checked)
      };
      fetch(apiBase + "/api/chat-widget/capture-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); }).then(function (result) {
        addMessage(body, "assistant", result.ok ? "Thanks. Your details have been captured." : (result.data.error || "Could not capture lead."));
      });
    };
  }

  fetch(apiBase + "/api/chat-widget/config/" + encodeURIComponent(org))
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (!data.widget) return;
      state.config = data;
      render();
    });
})();
