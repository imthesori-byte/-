/* =========================================================
   홍승표 — personal site draft
   header · mobile menu · reveal · works filter · voice player
   ========================================================= */
(function () {
  "use strict";

  /* ---------------- Header ---------------- */
  var head = document.getElementById("site-head");
  var onScroll = function () {
    if (!head) return;
    head.classList.toggle("is-stuck", window.scrollY > 40);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- Mobile menu ---------------- */
  var menuBtn = document.getElementById("menu-btn");
  var menu = document.getElementById("mobile-menu");
  var menuOpen = false;
  var closeTimer = null;

  function openMenu() {
    if (!menu || !menuBtn) return;
    clearTimeout(closeTimer);
    menu.hidden = false;
    requestAnimationFrame(function () {
      menu.classList.add("is-open");
    });
    menuBtn.setAttribute("aria-expanded", "true");
    menuBtn.setAttribute("aria-label", "메뉴 닫기");
    document.body.style.overflow = "hidden";
    menuOpen = true;
  }

  function closeMenu() {
    if (!menu || !menuBtn) return;
    menu.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "메뉴 열기");
    document.body.style.overflow = "";
    menuOpen = false;
    closeTimer = setTimeout(function () {
      menu.hidden = true;
    }, 380);
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      menuOpen ? closeMenu() : openMenu();
    });
  }
  if (menu) {
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menuOpen) {
      closeMenu();
      if (menuBtn) menuBtn.focus();
    }
  });
  window.addEventListener("resize", function () {
    if (menuOpen && window.innerWidth > 1000) closeMenu();
  });

  /* ---------------- Reveal on scroll ---------------- */
  var revealables = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------------- Current section in nav ---------------- */
  var navLinks = document.querySelectorAll(".head-nav a");
  var sections = [];
  navLinks.forEach(function (link) {
    var id = link.getAttribute("href");
    var el = id && id.length > 1 ? document.querySelector(id) : null;
    if (el) sections.push({ el: el, link: link });
  });
  /* the contact section has no nav item: entering it clears the underline */
  var contactSection = document.getElementById("contact");
  if (contactSection) sections.push({ el: contactSection, link: null });
  if ("IntersectionObserver" in window && sections.length) {
    var navIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (l) { l.classList.remove("is-current"); });
          var hit = sections.filter(function (s) { return s.el === entry.target; })[0];
          if (hit && hit.link) hit.link.classList.add("is-current");
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (s) { navIO.observe(s.el); });
  }

  /* ---------------- Works filter ---------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".works-tabs button"));
  var works = Array.prototype.slice.call(document.querySelectorAll("#works-grid .work"));

  function applyFilter(filter) {
    var shown = 0;
    works.forEach(function (work, i) {
      var match = filter === "all" || work.getAttribute("data-cat") === filter;
      work.classList.remove("is-in");
      if (match) {
        work.removeAttribute("hidden");
        shown++;
        var delay = Math.min(shown, 12) * 28;
        work.style.animationDelay = delay + "ms";
        /* force restart of the entry animation */
        void work.offsetWidth;
        work.classList.add("is-in");
      } else {
        work.setAttribute("hidden", "");
        work.style.animationDelay = "";
      }
    });
    return shown;
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      applyFilter(tab.getAttribute("data-filter"));
    });
  });
  applyFilter("all");

  /* ---------------- Voice player ---------------- */
  var PEAKS = [0.785,0.958,0.908,0.703,0.257,0.408,0.852,0.625,0.873,0.777,0.214,0.083,0.81,0.894,0.917,0.774,0.484,0.835,0.791,0.611,0.475,0.705,0.653,0.839,0.707,0.133,0.927,0.845,0.636,0.853,0.227,0.338,0.894,0.657,0.736,0.507,0.455,0.902,0.594,0.558,0.02,0.926,0.948,0.621,0.325,0.667,0.766,0.86,0.971,0.789,0.251,0.154,0.796,0.786,0.927,0.418,0.195,0.854,0.623,0.401,0.56,0.897,0.601,0.521,0.692,0.284,0.766,1,0.706,0.854,0.801,0.538,0.782,0.985,0.872,0.803,0.846,0.32,0.166,0.711,0.56,0.873,0.73,0.829,0.13,0.857,0.522,0.618,0.187,0.04,0.761,0.569,0.439,0.588,0.367,0.073,0.786,0.7,0.863,0.713,0.595,0.605,0.7,0.224,0.641,0.318,0.761,0.563,0.178,0];

  var player = document.getElementById("player");
  var audio = document.getElementById("voice-audio");
  var playBtn = document.getElementById("play-btn");
  var wave = document.getElementById("wave");
  var bars = document.getElementById("wave-bars");
  var fill = document.getElementById("wave-fill");
  var tCur = document.getElementById("t-cur");
  var tDur = document.getElementById("t-dur");
  var lastBars = 0;

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function buildWave() {
    if (!wave || !bars || !fill) return;
    var width = wave.clientWidth || 420;
    var count = Math.round(width / 5.2);
    count = Math.max(26, Math.min(PEAKS.length, count));
    if (count === lastBars) return;
    lastBars = count;

    var bgHtml = "";
    var fgHtml = "";
    for (var i = 0; i < count; i++) {
      var p = PEAKS[Math.floor((i / count) * PEAKS.length)];
      var h = Math.max(0.12, p).toFixed(3);
      var bar = '<i style="--h:' + h + '"></i>';
      bgHtml += bar;
      fgHtml += bar;
    }
    bars.innerHTML = bgHtml;
    fill.innerHTML = fgHtml;
  }

  function paint() {
    if (!audio || !wave) return;
    var d = audio.duration;
    var ratio = d && isFinite(d) ? audio.currentTime / d : 0;
    var pct = (ratio * 100).toFixed(2) + "%";
    wave.style.setProperty("--p", pct);
    wave.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    if (tCur) tCur.textContent = fmt(audio.currentTime);
  }

  if (player && audio) {
    buildWave();
    window.addEventListener("resize", function () {
      lastBars = 0;
      buildWave();
    });

    var loaded = false;
    audio.addEventListener("loadedmetadata", function () {
      loaded = true;
      if (tDur) tDur.textContent = fmt(audio.duration);
    });
    audio.addEventListener("timeupdate", paint);
    audio.addEventListener("play", function () {
      player.classList.add("is-playing");
      playBtn.setAttribute("aria-pressed", "true");
      playBtn.setAttribute("aria-label", "목소리 샘플 일시정지");
    });
    audio.addEventListener("pause", function () {
      player.classList.remove("is-playing");
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.setAttribute("aria-label", "목소리 샘플 재생");
    });
    audio.addEventListener("ended", function () {
      player.classList.remove("is-playing");
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.setAttribute("aria-label", "목소리 샘플 다시 듣기");
      paint();
    });
    audio.addEventListener("error", function () {
      player.classList.add("has-error");
      if (tDur) tDur.textContent = "--:--";
      var title = player.querySelector(".player-title");
      if (title) title.textContent = "음성 파일을 불러오지 못했습니다";
    });

    playBtn.addEventListener("click", function () {
      if (audio.paused) {
        var p = audio.play();
        if (p && p.catch) {
          p.catch(function () {
            /* autoplay policies or a missing file */
          });
        }
      } else {
        audio.pause();
      }
    });

    /* seek: click + drag */
    var seeking = false;
    function seekFromEvent(e) {
      var rect = wave.getBoundingClientRect();
      var ratio = (e.clientX - rect.left) / rect.width;
      ratio = Math.max(0, Math.min(1, ratio));
      var d = audio.duration;
      if (d && isFinite(d)) {
        audio.currentTime = ratio * d;
        paint();
      }
    }
    wave.addEventListener("pointerdown", function (e) {
      seeking = true;
      wave.setPointerCapture && wave.setPointerCapture(e.pointerId);
      seekFromEvent(e);
    });
    wave.addEventListener("pointermove", function (e) {
      if (seeking) seekFromEvent(e);
    });
    wave.addEventListener("pointerup", function () { seeking = false; });
    wave.addEventListener("pointercancel", function () { seeking = false; });

    wave.addEventListener("keydown", function (e) {
      var d = audio.duration || 0;
      if (!d) return;
      if (e.key === "ArrowRight") {
        audio.currentTime = Math.min(d, audio.currentTime + 5);
      } else if (e.key === "ArrowLeft") {
        audio.currentTime = Math.max(0, audio.currentTime - 5);
      } else if (e.key === "Home") {
        audio.currentTime = 0;
      } else if (e.key === "End") {
        audio.currentTime = d;
      } else if (e.key === " " || e.key === "Enter") {
        playBtn.click();
        e.preventDefault();
      } else {
        return;
      }
      e.preventDefault();
      paint();
    });

    paint();
    if (audio.readyState >= 1) {
      loaded = true;
      if (tDur) tDur.textContent = fmt(audio.duration);
    }
    /* keep the true length visible even before metadata arrives */
    if (!loaded && tDur) tDur.textContent = "0:48";
  }
})();
