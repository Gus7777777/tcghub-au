/* Homepage game banner for TCG Hub AU. No external libraries.
   Auto-rotates every data-interval ms (default 5s), looping forever.
   Hover and keyboard focus pause the timer and resume on leave.
   The Pause button is a user pause and stays paused until Play is pressed.
   prefers-reduced-motion still auto-rotates; CSS uses a short fade instead of a long transition.
   Hidden tabs pause; becoming visible again resumes (unless the user pressed Pause). */
(function () {
  "use strict";

  var root = document.querySelector(".hero-carousel");
  if (!root) return;

  var slides = Array.prototype.slice.call(root.querySelectorAll(".hc-slide"));
  var dots = Array.prototype.slice.call(root.querySelectorAll(".hc-dot"));
  var prev = root.querySelector(".hc-prev");
  var next = root.querySelector(".hc-next");
  var toggle = root.querySelector(".hc-toggle");
  var live = root.querySelector(".hc-live");
  var viewport = root.querySelector(".hc-viewport");
  if (!slides.length) return;

  var interval = parseInt(root.getAttribute("data-interval") || "5000", 10);
  if (!interval || interval < 1000) interval = 5000;

  var index = Math.max(0, slides.findIndex(function (s) { return s.classList.contains("is-active"); }));
  if (index < 0) index = 0;
  var timer = null;
  var paused = false; /* only the Pause button sets this */
  var hovering = false;
  var focused = false;

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function applyMotionClass() {
    if (reducedMotion()) root.classList.add("hc-reduced");
    else root.classList.remove("hc-reduced");
  }

  function slideLabel(i) {
    var el = slides[i];
    return (el && el.getAttribute("data-label")) || ("Slide " + (i + 1));
  }

  function go(to) {
    if (to < 0) to = slides.length - 1;
    if (to >= slides.length) to = 0;
    if (to === index) return;
    slides[index].classList.remove("is-active");
    slides[index].setAttribute("aria-hidden", "true");
    index = to;
    slides[index].classList.add("is-active");
    slides[index].setAttribute("aria-hidden", "false");
    root.setAttribute("data-active-index", String(index));
    dots.forEach(function (dot, i) {
      var on = i === index;
      dot.classList.toggle("is-active", on);
      dot.setAttribute("aria-selected", on ? "true" : "false");
      dot.setAttribute("tabindex", on ? "0" : "-1");
    });
    if (live) live.textContent = slideLabel(index);
  }

  function canRun() {
    return !paused && !hovering && !focused && !(typeof document.hidden === "boolean" && document.hidden);
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function restart() {
    stopTimer();
    if (!canRun()) return;
    timer = setInterval(function () { go(index + 1); }, interval);
  }

  function syncToggle() {
    root.setAttribute("data-paused", paused ? "true" : "false");
    if (!toggle) return;
    if (paused) {
      toggle.setAttribute("aria-pressed", "true");
      toggle.setAttribute("aria-label", "Play automatic slideshow");
      toggle.textContent = "Play";
    } else {
      toggle.setAttribute("aria-pressed", "false");
      toggle.setAttribute("aria-label", "Pause automatic slideshow");
      toggle.textContent = "Pause";
    }
  }

  function play() {
    paused = false;
    syncToggle();
    restart();
  }

  function pause() {
    paused = true;
    syncToggle();
    stopTimer();
  }

  if (prev) prev.addEventListener("click", function () { go(index - 1); restart(); });
  if (next) next.addEventListener("click", function () { go(index + 1); restart(); });
  if (toggle) {
    toggle.addEventListener("click", function () {
      if (paused) play();
      else pause();
    });
  }
  dots.forEach(function (dot, i) {
    dot.addEventListener("click", function () { go(i); restart(); });
  });

  root.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { go(index - 1); restart(); e.preventDefault(); }
    else if (e.key === "ArrowRight") { go(index + 1); restart(); e.preventDefault(); }
    else if (e.key === "Home") { go(0); restart(); e.preventDefault(); }
    else if (e.key === "End") { go(slides.length - 1); restart(); e.preventDefault(); }
  });

  root.addEventListener("mouseenter", function () { hovering = true; restart(); });
  root.addEventListener("mouseleave", function () { hovering = false; restart(); });

  root.addEventListener("focusin", function () { focused = true; restart(); });
  root.addEventListener("focusout", function () {
    setTimeout(function () {
      focused = root.contains(document.activeElement);
      restart();
    }, 0);
  });

  document.addEventListener("visibilitychange", function () { restart(); });

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var onMQ = function () { applyMotionClass(); };
    if (mq.addEventListener) mq.addEventListener("change", onMQ);
    else if (mq.addListener) mq.addListener(onMQ);
  }

  var startX = null, startY = null, pointerId = null;
  function onDown(e) {
    startX = e.clientX;
    startY = e.clientY;
    pointerId = e.pointerId;
  }
  function onUp(e) {
    if (startX === null) return;
    if (pointerId !== null && e.pointerId !== pointerId) return;
    var dx = e.clientX - startX;
    var dy = e.clientY - startY;
    startX = startY = pointerId = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    go(index + (dx < 0 ? 1 : -1));
    restart();
  }
  if (viewport) {
    viewport.addEventListener("pointerdown", onDown);
    viewport.addEventListener("pointerup", onUp);
    viewport.addEventListener("pointercancel", function () { startX = startY = pointerId = null; });
  }

  applyMotionClass();
  slides.forEach(function (s, i) { s.setAttribute("aria-hidden", i === index ? "false" : "true"); });
  root.setAttribute("data-active-index", String(index));
  /* Start autoplay immediately. Do not start paused, including when reduced motion is on. */
  play();
})();
