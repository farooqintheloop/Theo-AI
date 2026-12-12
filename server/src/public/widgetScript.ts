export const widgetScript = String.raw`(function () {
  var script = document.currentScript || document.querySelector("script[data-theo-key]");
  if (!script) return;
  var publicKey = script.getAttribute("data-theo-key");
  if (!publicKey) return;
  var apiRoot = (script.getAttribute("src") || "").replace(/\/widget\.js(?:\?.*)?$/, "");
  var visitorKey = "theo_visitor_" + publicKey;
  var convKey = "theo_conv_" + publicKey;
  var visitorId = localStorage.getItem(visitorKey);
  if (!visitorId) {
    visitorId = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(visitorKey, visitorId);
  }
  var conversationId = sessionStorage.getItem(convKey) || "";

  var style = document.createElement("style");
  style.textContent = [
    "#theo-widget-root{all:initial;font-family:Inter,system-ui,sans-serif;position:fixed;right:16px;bottom:16px;z-index:2147483000;}",
    "#theo-widget-root *{box-sizing:border-box;font-family:inherit;}",
    "#theo-launcher{width:56px;height:56px;border:0;border-radius:999px;background:#6d4aff;color:#fff;cursor:pointer;box-shadow:0 8px 24px rgba(109,74,255,.35);font-size:22px;}",
    "#theo-panel{display:none;width:min(360px,calc(100vw - 24px));height:480px;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 18px 50px rgba(17,17,17,.2);flex-direction:column;margin-bottom:12px;}",
    "#theo-widget-root.open #theo-panel{display:flex;}",
    "#theo-head{background:#6d4aff;color:#fff;padding:14px 16px;}",
    "#theo-head strong{display:block;font-size:14px;}",
    "#theo-head span{font-size:12px;opacity:.85;}",
    "#theo-log{flex:1;overflow:auto;padding:12px;background:#f7f5fb;}",
    ".theo-msg{max-width:85%;margin:0 0 8px;padding:8px 12px;border-radius:16px;font-size:13px;line-height:1.4;white-space:pre-wrap;}",
    ".theo-bot{background:#ece7ff;color:#1a1228;border-top-left-radius:4px;}",
    ".theo-user{background:#6d4aff;color:#fff;margin-left:auto;border-top-right-radius:4px;}",
    "#theo-form{display:flex;gap:8px;padding:10px;border-top:1px solid #eee;background:#fff;}",
    "#theo-input{flex:1;border:1px solid #ddd;border-radius:999px;padding:10px 12px;font-size:13px;outline:none;}",
    "#theo-send{border:0;background:#6d4aff;color:#fff;border-radius:999px;width:40px;height:40px;cursor:pointer;}"
  ].join("");
  document.head.appendChild(style);

  var root = document.createElement("div");
  root.id = "theo-widget-root";
  root.innerHTML = '<div id="theo-panel"><div id="theo-head"><strong>THEO</strong><span>AI receptionist</span></div><div id="theo-log"></div><form id="theo-form"><input id="theo-input" autocomplete="off" placeholder="Ask a question"/><button id="theo-send" type="submit">➤</button></form></div><button id="theo-launcher" type="button" aria-label="Open chat">💬</button>';
  document.body.appendChild(root);

  var panelOpen = false;
  var log = root.querySelector("#theo-log");
  var headName = root.querySelector("#theo-head strong");
  var headSub = root.querySelector("#theo-head span");
  var input = root.querySelector("#theo-input");
  var enabled = true;

  function addMsg(role, text) {
    var el = document.createElement("div");
    el.className = "theo-msg " + (role === "assistant" ? "theo-bot" : "theo-user");
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  function api(path, options) {
    return fetch(apiRoot + path, options).then(function (res) {
      return res.json().then(function (body) {
        if (!res.ok) throw body;
        return body;
      });
    });
  }

  root.querySelector("#theo-launcher").addEventListener("click", function () {
    panelOpen = !panelOpen;
    root.classList.toggle("open", panelOpen);
  });

  api("/api/public/widget-config?publicKey=" + encodeURIComponent(publicKey) + "&visitorId=" + encodeURIComponent(visitorId) + (conversationId ? "&conversationId=" + encodeURIComponent(conversationId) : ""), { method: "GET" })
    .then(function (config) {
      headName.textContent = config.employeeName || "Reception";
      headSub.textContent = (config.businessName || "") + " receptionist";
      enabled = !!config.enabled;
      if (Array.isArray(config.history) && config.history.length) {
        config.history.forEach(function (item) { addMsg(item.role, item.content); });
      } else {
        addMsg("assistant", config.greeting || "Hello, how can I help?");
      }
      if (!enabled) addMsg("assistant", "This receptionist is currently offline.");
    })
    .catch(function () {
      addMsg("assistant", "Chat is unavailable right now.");
      enabled = false;
    });

  root.querySelector("#theo-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var text = (input.value || "").trim();
    if (!text || !enabled) return;
    input.value = "";
    addMsg("customer", text);
    api("/api/public/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        publicKey: publicKey,
        visitorId: visitorId,
        conversationId: conversationId || undefined,
        message: text
      })
    })
      .then(function (body) {
        if (body.conversationId) {
          conversationId = body.conversationId;
          sessionStorage.setItem(convKey, conversationId);
        }
        addMsg("assistant", body.reply || "");
      })
      .catch(function (err) {
        addMsg("assistant", (err && err.message) || "Sorry, I could not send that.");
      });
  });
})();
`
