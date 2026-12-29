/*
 * 按鈕極光 + 爆炸半徑（可配置）
 * O: 主按鈕 hover/focus 時出現旋轉漸層邊框（極光）；點擊時以 data-burst 為半徑發出顆粒爆破，
 *    爆破範圍與強度完全由 data-burst 決定（0 = 不爆），方便逐項測試。
 * L: 純 DOM/Canvas 2d；無外部依賴；prefers-reduced-motion 只保留 hover 邊框、不發顆粒；
 *    動畫結束移除 canvas，不留殘存節點或 rAF。
 * E: window.__burstProbe = {radius,count,maxDist,active,t} 供測試讀取；window.__burstResults 為頁面自測結果。
 */
(function () {
  "use strict";

  var COLORS = ["#B6A7D8", "#D8D2F0", "#191970", "#9E93C4"];
  var DURATION = 900; // ms
  var currentRun = 0;
  var activeCv = null;

  function prefersReduce() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function burst(btn) {
    if (prefersReduce()) return;
    // 快速連點：先收殲上一顆，避免多個 burst 互相覆寫 probe / 殘留 canvas
    if (activeCv && activeCv.parentNode) activeCv.parentNode.removeChild(activeCv);
    activeCv = null;
    currentRun += 1;
    var runId = currentRun;

    var R = parseFloat(btn.getAttribute("data-burst") || "0");
    if (!isFinite(R) || R <= 0) {
      window.__burstProbe = { id: runId, radius: R, count: 0, maxDist: 0, active: false, t: 1 };
      return;
    }

    var rect = btn.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pad = 24;
    var size = Math.ceil(R * 2 + pad * 2);
    var left = cx - size / 2;
    var top = cy - size / 2;

    var cv = document.createElement("canvas");
    cv.setAttribute("data-burst-canvas", "1");
    cv.width = Math.floor(size * dpr);
    cv.height = Math.floor(size * dpr);
    cv.style.cssText =
      "position:fixed;left:" + left + "px;top:" + top + "px;" +
      "width:" + size + "px;height:" + size + "px;z-index:9999;pointer-events:none;";
    document.body.appendChild(cv);
    activeCv = cv;

    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var N = 26;
    var parts = [];
    for (var i = 0; i < N; i++) {
      parts.push({
        a: Math.random() * Math.PI * 2,
        speed: 0.55 + Math.random() * 0.45,
        size: 1.2 + Math.random() * 2.2,
        c: COLORS[i % COLORS.length]
      });
    }

    window.__burstProbe = { id: runId, radius: R, count: N, maxDist: 0, active: true, t: 0 };
    var start = performance.now();

    function frame() {
      if (runId !== currentRun) {
        if (cv.parentNode) cv.parentNode.removeChild(cv);
        if (activeCv === cv) activeCv = null;
        return;
      }
      var now = performance.now();
      var p = Math.min(1, (now - start) / DURATION);
      var e = 1 - Math.pow(1 - p, 3); // ease-out：先快後慢
      ctx.clearRect(0, 0, size, size);

      var cxp = size / 2;
      var cyp = size / 2;
      var maxSeen = 0;

      for (var j = 0; j < parts.length; j++) {
        var dist = parts[j].speed * R * e;
        var x = cxp + Math.cos(parts[j].a) * dist;
        var y = cyp + Math.sin(parts[j].a) * dist;
        maxSeen = Math.max(maxSeen, dist);
        ctx.globalAlpha = (1 - p) * 0.9;
        ctx.fillStyle = parts[j].c;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.4, parts[j].size * (1 - p * 0.5)), 0, Math.PI * 2);
        ctx.fill();
      }

      window.__burstProbe.maxDist = maxSeen;
      window.__burstProbe.t = p;

      if (p < 1) {
        // setTimeout 迴圈：即使在無法獲得 rAF 樣本的背景/Headless 環境仍能前進；16ms ≈ 60fps
        setTimeout(frame, 16);
      } else {
        if (runId !== currentRun) return;
        window.__burstProbe.active = false;
        window.__burstProbe.removed = true;
        if (cv.parentNode) cv.parentNode.removeChild(cv);
        if (activeCv === cv) activeCv = null;
      }
    }

    setTimeout(frame, 16);
  }

  function init() {
    var btns = [].slice.call(document.querySelectorAll("[data-aurora]"));
    btns.forEach(function (btn) {
      btn.classList.add("btn-aurora");
      btn.addEventListener("click", function (e) {
        // 讓點擊本身的行為（連結）仍會發生；爆破只在 click 時補上。
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        burst(btn);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();