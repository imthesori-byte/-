/* 더소리 칼럼 — 분류 탭 · 검색 */
(function () {
  "use strict";

  var grid = document.getElementById("columns-grid");
  if (!grid) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  var input = document.getElementById("q");
  var resultLine = document.getElementById("result-line");
  var emptyState = document.getElementById("empty-state");
  var countFact = document.getElementById("fact-count");
  var form = document.getElementById("search-form");

  var currentCat = "all";
  var currentQuery = "";

  function countOf(cat) {
    if (cat === "all") return cards.length;
    return cards.filter(function (c) { return c.getAttribute("data-cat") === cat; }).length;
  }

  tabs.forEach(function (tab) {
    var cat = tab.getAttribute("data-cat");
    var badge = tab.querySelector(".tab-count");
    if (badge) badge.textContent = " " + countOf(cat);
  });

  if (countFact) countFact.textContent = String(cards.length);

  function matches(card) {
    if (currentCat !== "all" && card.getAttribute("data-cat") !== currentCat) return false;
    if (!currentQuery) return true;
    var hay = (card.getAttribute("data-keywords") || "") + " " + card.textContent;
    return hay.toLowerCase().indexOf(currentQuery.toLowerCase()) !== -1;
  }

  function render() {
    var shown = 0;
    cards.forEach(function (card) {
      var ok = matches(card);
      card.hidden = !ok;
      if (ok) shown += 1;
    });

    if (emptyState) emptyState.hidden = shown !== 0;
    if (resultLine) {
      var label = "";
      if (currentCat !== "all") {
        var active = tabs.filter(function (t) { return t.getAttribute("data-cat") === currentCat; })[0];
        if (active) label = active.textContent.replace(/\d+$/, "").trim();
      }
      if (currentQuery) {
        resultLine.textContent = (label ? label + " · " : "") + "\u201c" + currentQuery + "\u201d 검색 결과 " + shown + "편";
      } else {
        resultLine.textContent = (label ? label + " · " : "") + "전체 " + shown + "편";
      }
    }

    syncUrl();
  }

  function syncUrl() {
    if (!window.history || !window.history.replaceState) return;
    var params = new URLSearchParams();
    if (currentCat !== "all") params.set("cat", currentCat);
    if (currentQuery) params.set("q", currentQuery);
    var qs = params.toString();
    var url = window.location.pathname + (qs ? "?" + qs : "");
    window.history.replaceState(null, "", url + window.location.hash);
  }

  function selectTab(cat) {
    currentCat = cat;
    tabs.forEach(function (t) {
      t.setAttribute("aria-selected", t.getAttribute("data-cat") === cat ? "true" : "false");
    });
    render();
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      selectTab(tab.getAttribute("data-cat"));
    });
  });

  if (input) {
    input.addEventListener("input", function () {
      currentQuery = input.value.trim();
      render();
    });
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      currentQuery = input ? input.value.trim() : "";
      render();
    });
  }

  /* 첫 화면: 주소의 cat·q 값을 반영 */
  var params = new URLSearchParams(window.location.search);
  var catParam = params.get("cat");
  var qParam = params.get("q");
  if (catParam && tabs.some(function (t) { return t.getAttribute("data-cat") === catParam; })) {
    currentCat = catParam;
  }
  if (qParam && input) {
    currentQuery = qParam;
    input.value = qParam;
  }
  selectTab(currentCat);
})();
