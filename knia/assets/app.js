/* 한국낭독지도사협회 · 홈페이지 스크립트 */
(function () {
  'use strict';

  var header = document.getElementById('siteHeader');
  var toggle = document.querySelector('.nav-toggle');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var mq = window.matchMedia('(max-width: 1080px)');

  /* ---------- sticky header state ---------- */
  var lastY = -1;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (y === lastY) return;
    lastY = y;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    syncActive(y);
  }

  /* ---------- scroll spy ---------- */
  var targets = navLinks.map(function (a) {
    var id = a.getAttribute('href').replace('#', '');
    return { link: a, el: document.getElementById(id) };
  }).filter(function (t) { return t.el; });

  function syncActive(y) {
    if (!targets.length) return;
    var probe = y + (header ? header.offsetHeight : 72) + 80;
    var current = null;
    var currentTop = -Infinity;
    targets.forEach(function (t) {
      var top = t.el.getBoundingClientRect().top + y;
      if (top <= probe && top > currentTop) { current = t.link; currentTop = top; }
    });
    targets.forEach(function (t) {
      t.link.classList.toggle('is-active', t.link === current);
    });
  }

  var ticking = false;
  function requestScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      onScroll();
    });
  }
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  onScroll();

  /* ---------- mobile menu ---------- */
  function setMenu(open) {
    if (!header || !toggle) return;
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    var label = toggle.querySelector('.sr-only');
    if (label) label.textContent = open ? '메뉴 닫기' : '메뉴 열기';
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      setMenu(!header.classList.contains('is-open'));
    });
  }
  navLinks.forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  var cta = document.querySelector('.nav-cta');
  if (cta) cta.addEventListener('click', function () { setMenu(false); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });
  document.addEventListener('click', function (e) {
    if (!header || !header.classList.contains('is-open')) return;
    if (!header.contains(e.target)) setMenu(false);
  });
  if (mq.addEventListener) {
    mq.addEventListener('change', function (e) { if (!e.matches) setMenu(false); });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- inquiry type pre-select from CTA links ---------- */
  var form = document.getElementById('inquiryForm');
  var status = document.getElementById('formStatus');
  var typeSelect = document.getElementById('f-type');

  function selectInquiryType(type) {
    if (!typeSelect || !type) return false;
    var options = Array.prototype.slice.call(typeSelect.options);
    var match = options.filter(function (o) {
      return o.value === type || o.text === type;
    })[0];
    if (!match) return false;
    typeSelect.value = match.value;
    return true;
  }

  /* 받침에 따라 '로/으로'를 골라 문장이 자연스럽게 읽히도록 */
  function roParticle(word) {
    var last = word.charCodeAt(word.length - 1);
    if (last < 0xAC00 || last > 0xD7A3) return '으로';
    var jong = (last - 0xAC00) % 28;
    if (jong === 0 || jong === 8) return '로';
    return '으로';
  }

  function announceInquiryType() {
    if (!status || !typeSelect) return;
    status.textContent = '문의 유형이 ‘' + typeSelect.value + '’' + roParticle(typeSelect.value) + ' 선택되었습니다. 문의 내용을 적어 보내 주세요.';
    status.classList.add('is-visible');
  }

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-inquiry]') : null;
    if (!el) return;
    if (selectInquiryType(el.getAttribute('data-inquiry'))) announceInquiryType();
  });

  /* ?type=파라미터로도 문의 유형을 미리 고를 수 있습니다 */
  try {
    var preset = new URLSearchParams(window.location.search).get('type');
    if (preset && selectInquiryType(preset)) announceInquiryType();
  } catch (err) { /* 구형 브라우저는 무시 */ }

  /* ---------- inquiry form → Netlify Forms 접수 ---------- */
  if (form) {
    var submitBtn = form.querySelector('.form-submit');
    var submitLabel = submitBtn ? submitBtn.textContent : '문의 보내기';

    var showStatus = function (text, tone) {
      if (!status) return;
      status.textContent = text;
      status.classList.add('is-visible');
      status.classList.remove('is-error', 'is-success');
      if (tone) status.classList.add(tone === 'error' ? 'is-error' : 'is-success');
    };

    var setBusy = function (busy) {
      if (!submitBtn) return;
      submitBtn.disabled = !!busy;
      submitBtn.textContent = busy ? '보내는 중…' : submitLabel;
      form.setAttribute('aria-busy', busy ? 'true' : 'false');
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var val = function (name) {
        var field = form.elements[name];
        return field ? String(field.value || '').trim() : '';
      };

      var name = val('name');
      var phone = val('phone');
      var email = val('email');
      var message = val('message');
      var consent = form.elements.privacy_consent && form.elements.privacy_consent.checked;

      if (!name || !phone || !message || !consent) {
        showStatus('성함, 연락처, 문의 내용을 적어 주시고 개인정보 수집·이용에 동의해 주세요.', 'error');
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus('이메일 주소 형식을 확인해 주세요.', 'error');
        return;
      }

      /* 허니팟(bot-field)은 사람이 비워 두는 칸이라 그대로 전송합니다. */
      var body = new URLSearchParams(new FormData(form)).toString();

      /* 서버 폼 접수가 없는 호스팅(GitHub Pages 등)에서는 메일 앱으로 넘깁니다. */
      var mailtoFallback = function () {
        var data = {
          name: name,
          phone: phone,
          email: email,
          organization: val('organization'),
          type: val('type'),
          message: message
        };
        var lines = ['성함: ' + data.name, '연락처: ' + data.phone];
        if (data.email) lines.push('이메일: ' + data.email);
        if (data.organization) lines.push('기관명: ' + data.organization);
        if (data.type) lines.push('문의 유형: ' + data.type);
        lines.push('', data.message);
        var subject = '[홈페이지 문의] ' + (data.type || '문의');
        return 'mailto:hkvoice@naver.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      };

      setBusy(true);
      showStatus('문의를 접수하고 있습니다…', 'success');

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        form.reset();
        setBusy(false);
        showStatus('문의가 정상적으로 접수되었습니다. 확인 후 연락드리겠습니다.', 'success');
      }).catch(function () {
        setBusy(false);
        showStatus('메일 앱으로 문의 내용을 보내 드립니다. 창이 열리지 않으면 hkvoice@naver.com 또는 031-556-8963으로 연락 주세요.', 'error');
        window.location.href = mailtoFallback();
      });
    });
  }
})();
