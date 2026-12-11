/* /en/ — page behaviour: menu, sticky head, reveal, sample modal */
(function () {
  "use strict";

  var head = document.getElementById("site-head");
  var menuBtn = document.getElementById("menu-btn");
  var menu = document.getElementById("mobile-menu");

  /* ---------- sticky header ---------- */
  function onScroll() {
    if (head) head.classList.toggle("is-stuck", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.hidden = !open;
    menu.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
  }
  if (menu) {
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }
  window.addEventListener("resize", function () {
    if (window.innerWidth > 1000) setMenu(false);
  });

  /* ---------- reveal on scroll ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- sample modal ---------- */
  var modal = document.getElementById("reel-modal");
  var frame = document.getElementById("reel-frame");
  var titleEl = document.getElementById("reel-title");
  var linkEl = document.getElementById("reel-link");
  var closeBtn = document.getElementById("reel-close");
  var canDialog = modal && typeof modal.showModal === "function";

  function openSample(id, title) {
    if (!id) return;
    var watch = "https://www.youtube.com/watch?v=" + id;
    if (!canDialog) {
      window.open(watch, "_blank", "noopener");
      return;
    }
    frame.innerHTML =
      '<iframe src="https://www.youtube.com/embed/' + id +
      '?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="' +
      (title || "Voice sample").replace(/"/g, "'") +
      '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    if (titleEl) titleEl.textContent = title || "Voice sample";
    if (linkEl) linkEl.href = watch;
    modal.showModal();
  }

  function closeSample() {
    if (!modal) return;
    if (frame) frame.innerHTML = "";
    if (modal.open) modal.close();
  }

  document.querySelectorAll("[data-video-id]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openSample(btn.getAttribute("data-video-id"), btn.getAttribute("data-video-title"));
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", closeSample);
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeSample();
    });
    modal.addEventListener("close", function () {
      if (frame) frame.innerHTML = "";
    });
  }

  /* ---------- form submitted ---------- */
  if (/[?&]sent=1/.test(window.location.search)) {
    var sent = document.getElementById("form-sent");
    if (sent) {
      sent.hidden = false;
      sent.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }
})();
