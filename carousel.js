/* Homepage game banner for TCG Hub AU. No external libraries. */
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

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var index = Math.max(0, slides.findIndex(function (s) { return s.classList.contains("is-active"); }));
  var timer = null;
  var paused = reduced;
  var hover = false;

  function slideLabel(i) {
    var el = slides[i];
    return (el && el.getAttribute("data-label")) || ("Slide " + (i + 1));
  }

  function go(to, user) {
    if (to < 0) to = slides.length - 1;
    if (to >= slides.length) to = 0;
    if (to === index) return;
    slides[index].classList.remove("is-active");
    slides[index].setAttribute("aria-hidden", "true");
    index = to;
    slides[index].classList.add("is-active");
    slides[index].setAttribute("aria-hidden", "false");
    dots.forEach(function (dot, i) {
      var on = i === index;
      dot.classList.toggle("is-active", on);
      dot.setAttribute("aria-selected", on ? "true" : "false");
      dot.setAttribute("tabindex", on ? "0" : "-1");
    });
    if (live) live.textContent = slideLabel(index);
    if (user) restart();
  }

  function play() {
    if (reduced) return;
    paused = false;
    root.setAttribute("data-paused", "false");
    if (toggle) {
      toggle.setAttribute("aria-pressed", "false");
      toggle.setAttribute("aria-label", "Pause automatic slideshow");
      toggle.textContent = "Pause";
    }
    restart();
  }

  function pause() {
    paused = true;
    root.setAttribute("data-paused", "true");
    if (timer) { clearInterval(timer); timer = null; }
    if (toggle) {
      toggle.setAttribute("aria-pressed", "true");
      toggle.setAttribute("aria-label", "Play automatic slideshow");
      toggle.textContent = "Play";
    }
  }

  function restart() {
    if (timer) { clearInterval(timer); timer = null; }
    if (paused || reduced || hover) return;
    timer = setInterval(function () { go(index + 1, false); }, interval);
  }

  function shouldHold() {
    return hover || (root.contains(document.activeElement));
  }

  if (prev) prev.addEventListener("click", function () { go(index - 1, true); });
  if (next) next.addEventListener("click", function () { go(index + 1, true); });
  if (toggle) toggle.addEventListener("click", function () { if (paused) play(); else pause(); });

  dots.forEach(function (dot, i) {
    dot.addEventListener("click", function () { go(i, true); });
  });

  root.addEventListener("keydown", function (e) {
    var keys = { ArrowLeft: -1, ArrowRight: 1, Home: "first", End: "last" };
    if (!(e.key in keys)) return;
    if (e.key === "Home") go(0, true);
    else if (e.key === "End") go(slides.length - 1, true);
    else go(index + keys[e.key], true);
    e.preventDefault();
  });

  root.addEventListener("mouseenter", function () { hover = true; if (timer) { clearInterval(timer); timer = null; } });
  root.addEventListener("mouseleave", function () { hover = false; restart(); });
  root.addEventListener("focusin", function () { if (timer) { clearInterval(timer); timer = null; } });
  root.addEventListener("focusout", function () { setTimeout(function () { if (!shouldHold()) restart(); }, 0); });

  /* Swipe / pointer */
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
    go(index + (dx < 0 ? 1 : -1), true);
  }
  if (viewport) {
    viewport.addEventListener("pointerdown", onDown);
    viewport.addEventListener("pointerup", onUp);
    viewport.addEventListener("pointercancel", function () { startX = startY = pointerId = null; });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var onMQ = function (ev) {
      reduced = ev.matches;
      if (reduced) pause();
      else play();
    };
    if (mq.addEventListener) mq.addEventListener("change", onMQ);
    else if (mq.addListener) mq.addListener(onMQ);
  }

  slides.forEach(function (s, i) { s.setAttribute("aria-hidden", i === index ? "false" : "true"); });
  if (reduced) pause();
  else play();
})();
