/*
 * 背景極光（午夜藍×薰衣草藍·單幀）
  * O: 用低不透明度藍色放射斑為頁面提供一層溫度，不搶內容；不做永續 rAF，省電也乾淨。
  * L: 純 canvas 2d；無外部依賴；resize 重新繪製一幀；prefers-reduced-motion 也只畫一幀。
  * E: 無全域狀態；首幀於 script 執行後立即完成。
  */
 (function () {
   "use strict";
   var cv = document.getElementById("aurora");
   if (!cv) return;
   var ctx = cv.getContext("2d");
   var W = 0, H = 0, DPR = 1;

   // 午夜藍 × 薰衣草藍：薰衣草 / 淺薰衣草 / 午夜 / 藍調灰
     var palette = [
       [182, 167, 216], [216, 210, 240], [25, 25, 112], [158, 147, 196]
     ];

   function resize() {
     DPR = Math.min(window.devicePixelRatio || 1, 1.5);
     W = cv.width = Math.floor(window.innerWidth * DPR);
     H = cv.height = Math.floor(window.innerHeight * DPR);
     cv.style.width = window.innerWidth + "px";
     cv.style.height = window.innerHeight + "px";
   }

   function draw() {
     if (!W || !H) return;
     ctx.clearRect(0, 0, W, H);
     ctx.globalCompositeOperation = "source-over";
     var strands = [
       { x: W * 0.82, y: H * -0.12, r: Math.max(W, H) * 0.62, c: palette[0], a: 0.055 },
       { x: W * 0.06, y: H * 1.10, r: Math.max(W, H) * 0.55, c: palette[1], a: 0.050 },
       { x: W * 0.50, y: H * 1.20, r: Math.max(W, H) * 0.60, c: palette[2], a: 0.040 },
       { x: W * 0.10, y: H * 0.05, r: Math.max(W, H) * 0.40, c: palette[3], a: 0.025 }
     ];
    for (var i = 0; i < strands.length; i++) {
      var s = strands[i];
      var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, "rgba(" + s.c[0] + "," + s.c[1] + "," + s.c[2] + "," + s.a + ")");
      g.addColorStop(1, "rgba(" + s.c[0] + "," + s.c[1] + "," + s.c[2] + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  resize();
  draw();
  window.addEventListener("resize", function () {
    resize();
    draw();
  }, { passive: true });
})();