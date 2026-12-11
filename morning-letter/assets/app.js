/* 홍승표의 아침 낭독 편지 — app.js
   정적 페이지에서 실제로 동작하는 것만 넣는다. 서버 저장·결제·자동 접수는 하지 않는다. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header ---------- */
  var header = $('#siteHeader');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile nav ---------- */
  var navToggle = $('.nav-toggle');
  var nav = $('#primaryNav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      var open = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
      document.body.classList.toggle('is-locked', !open);
      var label = $('.sr-only', navToggle);
      if (label) label.textContent = open ? '메뉴 열기' : '메뉴 닫기';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        navToggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        document.body.classList.remove('is-locked');
        var label = $('.sr-only', navToggle);
        if (label) label.textContent = '메뉴 열기';
      }
    });
  }

  /* ---------- reveal ---------- */
  var reveals = $$('.reveal');
  if (reveals.length && 'IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- audio player ---------- */
  var audio = $('#audio');
  var playBtn = $('#playBtn');
  var progress = $('#progress');
  var fill = $('#progressFill');
  var thumb = $('#progressThumb');
  var curEl = $('#curTime');
  var durEl = $('#durTime');
  var playIcon = $('#playIcon');
  var pauseIcon = $('#pauseIcon');

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' + s : s);
  }
  function paintAudio() {
    if (!audio) return;
    var dur = audio.duration || 0;
    var pct = dur ? (audio.currentTime / dur) * 100 : 0;
    if (fill) fill.style.width = pct + '%';
    if (thumb) thumb.style.left = pct + '%';
    if (curEl) curEl.textContent = fmt(audio.currentTime);
    if (durEl && dur) durEl.textContent = fmt(dur);
    if (progress) progress.setAttribute('aria-valuenow', String(Math.round(pct)));
  }
  if (audio && playBtn) {
    playBtn.addEventListener('click', function () {
      if (audio.paused) {
        var p = audio.play();
        if (p && p.catch) p.catch(function () {
          if (durEl) durEl.textContent = '재생 불가';
        });
      } else {
        audio.pause();
      }
    });
    audio.addEventListener('play', function () {
      playBtn.classList.add('is-playing');
      playBtn.setAttribute('aria-label', '낭독 샘플 일시정지');
      if (playIcon) playIcon.hidden = true;
      if (pauseIcon) pauseIcon.hidden = false;
    });
    audio.addEventListener('pause', function () {
      playBtn.classList.remove('is-playing');
      playBtn.setAttribute('aria-label', '낭독 샘플 재생');
      if (playIcon) playIcon.hidden = false;
      if (pauseIcon) pauseIcon.hidden = true;
    });
    audio.addEventListener('timeupdate', paintAudio);
    audio.addEventListener('loadedmetadata', paintAudio);
    audio.addEventListener('ended', function () {
      audio.currentTime = 0;
      paintAudio();
    });
    if (progress) {
      var seek = function (e) {
        var rect = progress.getBoundingClientRect();
        var x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
        var ratio = Math.min(1, Math.max(0, x / rect.width));
        if (audio.duration) audio.currentTime = ratio * audio.duration;
      };
      progress.addEventListener('click', seek);
      progress.addEventListener('keydown', function (e) {
        if (!audio.duration) return;
        if (e.key === 'ArrowRight') { audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { audio.currentTime = Math.max(0, audio.currentTime - 5); e.preventDefault(); }
      });
    }
  }

  /* ---------- copy ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (err) { reject(err); }
      finally { document.body.removeChild(ta); }
    });
  }
  function flash(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }
  var copyBtn = $('#copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      copyText(copyBtn.getAttribute('data-copy') || '')
        .then(function () { flash($('#copyStatus'), '복사되었습니다. 낭독 연습에 붙여 넣어 보세요.'); })
        .catch(function () { flash($('#copyStatus'), '복사가 되지 않았습니다. 문장을 직접 선택해 주세요.'); });
    });
  }

  /* ---------- archive ---------- */
  var grid = $('#archiveGrid');
  var search = $('#archiveSearch');
  var filters = $$('.filter');
  var empty = $('#archiveEmpty');
  var STORE_KEY = 'morningLetterFavorites.v1';
  var favs = [];

  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) favs = JSON.parse(raw) || [];
  } catch (e) { favs = []; }
  if (!Array.isArray(favs)) favs = [];

  function saveFavs() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(favs)); } catch (e) { /* 저장 불가(사생활 보호 모드 등) */ }
  }
  function isFav(id) { return favs.indexOf(id) !== -1; }

  var state = { mode: 'all', q: '' };

  function applyFilters() {
    if (!grid) return;
    var cards = $$('.a-card', grid);
    var shown = 0;
    cards.forEach(function (card) {
      var id = card.getAttribute('data-id');
      var free = card.getAttribute('data-free') === 'true';
      var haystack = (card.textContent || '').toLowerCase() + ' ' + (card.getAttribute('data-keywords') || '');
      var okMode = state.mode === 'all' || (state.mode === 'free' && free) || (state.mode === 'fav' && isFav(id));
      var okText = !state.q || haystack.indexOf(state.q) !== -1;
      var show = okMode && okText;
      card.hidden = !show;
      if (show) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  }

  $$('.fav').forEach(function (btn) {
    var id = btn.getAttribute('data-fav');
    btn.setAttribute('aria-pressed', String(isFav(id)));
    btn.addEventListener('click', function () {
      var i = favs.indexOf(id);
      if (i === -1) { favs.push(id); } else { favs.splice(i, 1); }
      saveFavs();
      $$('.fav').forEach(function (b) {
        if (b.getAttribute('data-fav') === id) b.setAttribute('aria-pressed', String(isFav(id)));
      });
      var fc = $('#favCount');
      if (fc) fc.textContent = String(favs.length);
      applyFilters();
    });
  });
  var favCountEl = $('#favCount');
  if (favCountEl) favCountEl.textContent = String(favs.length);

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.mode = btn.getAttribute('data-filter');
      filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      applyFilters();
    });
  });
  if (search) {
    search.addEventListener('input', function () {
      state.q = search.value.trim().toLowerCase();
      applyFilters();
    });
  }
  applyFilters();

  /* ---------- recorder ---------- */
  var recStart = $('#recStart');
  var recStop = $('#recStop');
  var recReset = $('#recReset');
  var recTimer = $('#recTimer');
  var recStatus = $('#recStatus');
  var recResult = $('#recResult');
  var recAudio = $('#recAudio');
  var recDownload = $('#recDownload');
  var recError = $('#recError');
  var recMsg = $('#recMsg');
  var wave = $('#wave');
  var mediaRecorder = null;
  var chunks = [];
  var stream = null;
  var tick = null;
  var seconds = 0;
  var recURL = null;
  var MAX_SECONDS = 300;

  function pickMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < list.length; i++) {
      if (MediaRecorder.isTypeSupported(list[i])) return list[i];
    }
    return '';
  }
  function setTimer(sec) {
    if (!recTimer) return;
    var m = Math.floor(sec / 60), s = sec % 60;
    recTimer.textContent = (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
  }
  function stopTracks() {
    if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
    }
  }
  function finishRec() {
    if (recStatus) { recStatus.textContent = '녹음 완료'; recStatus.classList.remove('is-live'); }
    if (wave) wave.classList.remove('is-live');
    if (recStart) recStart.disabled = false;
    if (recStop) recStop.disabled = true;
    if (recReset) recReset.disabled = false;
    clearInterval(tick); tick = null;
    stopTracks();
  }

  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) {
    if (recStart) { recStart.disabled = true; recStart.textContent = '녹음 미지원'; }
    if (recStatus) recStatus.textContent = '지원되지 않음';
    if (recError) recError.textContent = '이 브라우저에서는 녹음 기능을 사용할 수 없습니다. 휴대폰 기본 녹음 앱이나 Chrome 최신 버전을 이용해 주세요.';
  } else if (recStart && recStop && recReset) {
    recStart.addEventListener('click', function () {
      if (recError) recError.textContent = '';
      if (recMsg) recMsg.textContent = '';
      chunks = [];
      seconds = 0;
      setTimer(0);
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        stream = s;
        var mime = pickMime();
        try {
          mediaRecorder = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
        } catch (err) {
          mediaRecorder = new MediaRecorder(s);
        }
        mediaRecorder.addEventListener('dataavailable', function (ev) {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        });
        mediaRecorder.addEventListener('stop', function () {
          if (!chunks.length) {
            if (recError) recError.textContent = '녹음된 소리가 없습니다. 마이크 권한과 입력 장치를 확인해 주세요.';
            finishRec();
            return;
          }
          var type = mediaRecorder.mimeType || chunks[0].type || 'audio/webm';
          var blob = new Blob(chunks, { type: type });
          if (recURL) URL.revokeObjectURL(recURL);
          recURL = URL.createObjectURL(blob);
          if (recAudio) recAudio.src = recURL;
          if (recDownload) {
            var ext = type.indexOf('mp4') !== -1 ? 'm4a' : 'webm';
            recDownload.href = recURL;
            recDownload.setAttribute('download', '아침낭독연습.' + ext);
          }
          if (recResult) recResult.hidden = false;
          if (recMsg) recMsg.textContent = '내 목소리로 ' + formatLen(seconds) + ' 녹음했습니다. 한 번 들어 보고, 고칠 곳은 한 곳만 골라 보세요.';
          finishRec();
        });
        mediaRecorder.start();
        if (recStatus) { recStatus.textContent = '녹음 중'; recStatus.classList.add('is-live'); }
        if (wave) wave.classList.add('is-live');
        if (recStart) recStart.disabled = true;
        if (recStop) recStop.disabled = false;
        if (recReset) recReset.disabled = true;
        tick = setInterval(function () {
          seconds++;
          setTimer(seconds);
          if (seconds >= MAX_SECONDS) {
            if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
            clearInterval(tick); tick = null;
          }
        }, 1000);
      }).catch(function (err) {
        var name = err && err.name;
        var msg = '마이크를 사용할 수 없습니다.';
        if (name === 'NotAllowedError' || name === 'SecurityError') msg = '마이크 권한이 차단되었습니다. 브라우저 주소창의 권한 설정에서 마이크를 허용해 주세요.';
        else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') msg = '마이크 장치를 찾지 못했습니다. 마이크가 연결되어 있는지 확인해 주세요.';
        else if (name === 'NotReadableError') msg = '다른 프로그램이 마이크를 사용하고 있습니다. 사용 중인 앱을 닫고 다시 시도해 주세요.';
        if (recError) recError.textContent = msg;
        if (recStatus) { recStatus.textContent = '대기 중'; recStatus.classList.remove('is-live'); }
        if (wave) wave.classList.remove('is-live');
        stopTracks();
      });
    });

    recStop.addEventListener('click', function () {
      if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
      else finishRec();
    });

    recReset.addEventListener('click', function () {
      if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
      if (recAudio) { recAudio.pause(); recAudio.removeAttribute('src'); recAudio.load(); }
      if (recURL) { URL.revokeObjectURL(recURL); recURL = null; }
      if (recResult) recResult.hidden = true;
      if (recMsg) recMsg.textContent = '';
      if (recError) recError.textContent = '';
      chunks = [];
      seconds = 0;
      setTimer(0);
      if (recStatus) { recStatus.textContent = '대기 중'; recStatus.classList.remove('is-live'); }
      if (wave) wave.classList.remove('is-live');
      if (recStart) recStart.disabled = false;
      if (recStop) recStop.disabled = true;
      if (recReset) recReset.disabled = true;
      stopTracks();
    });
  }
  function formatLen(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m ? m + '분 ' : '') + s + '초';
  }
  window.addEventListener('pagehide', function () {
    if (mediaRecorder && mediaRecorder.state === 'recording') { try { mediaRecorder.stop(); } catch (e) {} }
    stopTracks();
    if (recURL) URL.revokeObjectURL(recURL);
  });

  /* ---------- plan preselect ---------- */
  var planSelect = $('#fPlan');
  $$('[data-plan]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!planSelect) return;
      var val = link.getAttribute('data-plan');
      $$('option', planSelect).forEach(function (opt) {
        if (opt.value === val) planSelect.value = val;
      });
    });
  });

  /* ---------- apply form ---------- */
  var form = $('#applyForm');
  var formError = $('#formError');
  var summary = $('#applySummary');
  var summaryText = $('#applySummaryText');
  var summaryMail = $('#summaryMail');
  var summaryNote = $('#summaryNote');
  var summaryCopy = $('#summaryCopy');
  var lastSummary = '';

  function digits(s) { return (s || '').replace(/[^0-9]/g, ''); }

  function buildSummary(d) {
    var today = new Date();
    var y = today.getFullYear(), mo = today.getMonth() + 1, da = today.getDate();
    var lines = [
      '[홍승표의 아침 낭독 편지] 구독 신청',
      '',
      '· 이름: ' + d.name,
      '· 연락처: ' + d.phone,
      '· 이메일: ' + d.email,
      '· 희망 상품: ' + d.plan,
      '· 결제 방법: ' + d.pay,
      '· 시작 희망일: ' + (d.start || '가능한 빨리'),
      '· 듣고 싶은 글·낭독 고민: ' + (d.note || '없음'),
      '',
      '신청일: ' + y + '-' + (mo < 10 ? '0' + mo : mo) + '-' + (da < 10 ? '0' + da : da),
      '※ 결제 전 확인을 위해 이 내용을 보내 주시면 입금 계좌와 인증코드를 안내해 드립니다.'
    ];
    return lines.join('\n');
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = $('#fName'), phoneEl = $('#fPhone'), emailEl = $('#fEmail');
      var data = {
        name: nameEl ? nameEl.value.trim() : '',
        phone: phoneEl ? phoneEl.value.trim() : '',
        email: emailEl ? emailEl.value.trim() : '',
        plan: planSelect ? planSelect.value : '',
        pay: $('#fPay') ? $('#fPay').value : '',
        start: $('#fStart') ? $('#fStart').value : '',
        note: $('#fNote') ? $('#fNote').value.trim() : ''
      };
      var problems = [];
      if (!data.name) problems.push(['#fName', '이름을 적어 주세요.']);
      if (digits(data.phone).length < 9) problems.push(['#fPhone', '연락처를 정확히 적어 주세요.']);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) problems.push(['#fEmail', '편지를 받으실 이메일 주소를 확인해 주세요.']);
      if (!data.plan) problems.push(['#fPlan', '희망 상품을 골라 주세요.']);
      var consent = $('#fConsent');
      if (consent && !consent.checked) problems.push(['#fConsent', '개인정보 수집·이용에 동의해 주세요.']);

      if (problems.length) {
        if (formError) formError.textContent = problems[0][1];
        var el = $(problems[0][0]);
        if (el && el.focus) el.focus();
        if (summary) summary.classList.remove('is-open');
        return;
      }
      if (formError) formError.textContent = '';
      lastSummary = buildSummary(data);
      if (summaryText) summaryText.textContent = lastSummary;
      if (summaryMail) {
        summaryMail.href = 'mailto:hkvoice@naver.com?subject=' +
          encodeURIComponent('[아침 낭독 편지] 구독 신청 - ' + data.name) +
          '&body=' + encodeURIComponent(lastSummary);
      }
      if (summaryNote) summaryNote.textContent = '위 내용을 ‘신청 내용 복사’로 복사해 문자·메신저로 보내시거나, ‘메일로 보내기’를 눌러 hkvoice@naver.com으로 보내 주세요. 이 화면은 신청을 자동으로 접수하지 않으며, 보내 주신 내용을 확인한 뒤 회신드립니다.';
      if (summary) {
        summary.classList.add('is-open');
        summary.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      }
    });
  }
  if (summaryCopy) {
    summaryCopy.addEventListener('click', function () {
      copyText(lastSummary || '')
        .then(function () { summaryCopy.textContent = '복사했습니다 ✓'; setTimeout(function () { summaryCopy.textContent = '신청 내용 복사'; }, 2200); })
        .catch(function () { summaryCopy.textContent = '직접 선택해 복사해 주세요'; });
    });
  }

  /* ---------- unlock ---------- */
  var unlockBtn = $('#unlockBtn');
  if (unlockBtn) {
    unlockBtn.addEventListener('click', function () {
      var input = $('#unlockCode');
      var msg = $('#unlockMsg');
      var code = input ? input.value.trim() : '';
      if (!code) {
        if (msg) msg.textContent = '인증코드를 입력해 주세요.';
        if (input) input.focus();
        return;
      }
      var body = '인증코드: ' + code + '\n\n이름: \n연락처: \n(확인을 위해 성함과 연락처를 함께 적어 주세요.)';
      window.location.href = 'mailto:hkvoice@naver.com?subject=' +
        encodeURIComponent('[인증코드 확인] 홍승표의 아침 낭독 편지') +
        '&body=' + encodeURIComponent(body);
      if (msg) msg.textContent = '메일 앱이 열리면 그대로 보내 주세요. 확인 후 회신드립니다.';
    });
  }

  /* ---------- legal modals ---------- */
  var modal = $('#modal');
  var modalBody = $('#modalBody');
  var modalTitle = $('#modalTitle');
  var modalSub = $('#modalSub');
  var meta = {
    terms: { title: '이용약관', sub: '시행일 2026년 12월 11일 · 더소리북앤스피치화술교습소' },
    privacy: { title: '개인정보처리방침', sub: '시행일 2026년 12월 11일 · 더소리북앤스피치화술교습소' },
    refund: { title: '환불 및 청약철회 규정', sub: '시행일 2026년 12월 11일 · 더소리북앤스피치화술교습소' }
  };
  var lastFocus = null;

  function openLegal(key) {
    var tpl = document.getElementById('tpl-' + key);
    if (!tpl || !modal) return;
    lastFocus = document.activeElement;
    if (modalBody) {
      modalBody.innerHTML = '';
      modalBody.appendChild(tpl.content.cloneNode(true));
      modalBody.scrollTop = 0;
    }
    if (modalTitle) modalTitle.textContent = meta[key].title;
    if (modalSub) modalSub.textContent = meta[key].sub;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    var closeBtn = $('.modal-close', modal);
    if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $$('[data-legal]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openLegal(btn.getAttribute('data-legal'));
    });
  });
  if (modal) {
    $$('[data-close]', modal).forEach(function (el) {
      el.addEventListener('click', closeModal);
    });
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') {
        var focusable = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
          .filter(function (el) { return el.offsetParent !== null; });
        if (!focusable.length) return;
        var first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- FAQ ---------- */
  $$('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var panel = document.getElementById(q.getAttribute('aria-controls'));
      if (!panel) return;
      var open = q.getAttribute('aria-expanded') === 'true';
      if (open) {
        q.setAttribute('aria-expanded', 'false');
        panel.style.height = panel.scrollHeight + 'px';
        requestAnimationFrame(function () { panel.style.height = '0px'; });
        var done = function () { panel.hidden = true; panel.style.height = ''; panel.removeEventListener('transitionend', done); };
        panel.addEventListener('transitionend', done);
      } else {
        panel.hidden = false;
        var h = panel.scrollHeight;
        panel.style.height = '0px';
        requestAnimationFrame(function () { panel.style.height = h + 'px'; });
        q.setAttribute('aria-expanded', 'true');
        var done2 = function () { panel.style.height = 'auto'; panel.removeEventListener('transitionend', done2); };
        panel.addEventListener('transitionend', done2);
      }
    });
  });
})();
