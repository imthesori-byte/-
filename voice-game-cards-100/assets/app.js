/* 「더소리 보이스 게임 카드 100선」(SERIES 04) 자체 판매 페이지 — app.js (v1.2 확정판 · 공개 배포용)
   ※ DRAFT_MODE = false — 주문서를 제출하면 FormSubmit(hkvoice@naver.com)으로 실제 전송된다.
   ※ 가격 확정(2026-12-31): 단품 24,000원(VAT 포함) · 3종 세트 49,000원 · 4종 풀세트 64,000원 · 5종 올인원(단행본+01~04) 74,000원 · 카드 100선 5종 세트(01~05 · 단행본 제외) 80,000원 · 6종 올인원(단행본+01~05) 89,000원.
     주문 상품 <select>의 option[data-price] 값을 읽어 입금 금액·주문서 요약을 그 옵션 금액으로 만든다. */
var DRAFT_MODE = false;
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------
     1. 헤더 스크롤 그림자 + 현재 섹션 표시
     ------------------------------------------------------------------ */
  var header = $('#siteHeader');
  var spySections = ['about', 'targets', 'preview', 'toc', 'courses', 'order']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);
  var navLinks = $$('.nav-link[href^="#"]');

  function updateHeaderAndSpy() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
    var probe = window.scrollY + window.innerHeight * 0.35;
    var currentId = null;
    spySections.forEach(function (sec) {
      var top = sec.getBoundingClientRect().top + window.scrollY;
      if (top <= probe) currentId = sec.id;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + currentId);
    });
  }
  window.addEventListener('scroll', updateHeaderAndSpy, { passive: true });
  window.addEventListener('resize', updateHeaderAndSpy);
  updateHeaderAndSpy();

  /* ------------------------------------------------------------------
     2. 모바일 메뉴
     ------------------------------------------------------------------ */
  var nav = $('#primaryNav');
  var navToggle = $('.nav-toggle');
  if (nav && navToggle) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    $$('.nav-link', nav).forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ------------------------------------------------------------------
     3. 등장 애니메이션 (reveal)
     ------------------------------------------------------------------ */
  var revealEls = $$('.reveal');
  function revealPassed() {
    // 빠르게 스크롤해 화면을 지나쳐 버린 요소도, 뷰포트 위쪽에 있으면 드러낸다.
    revealEls.forEach(function (el) {
      if (el.classList.contains('is-visible')) return;
      var r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top < window.innerHeight * 0.94) el.classList.add('is-visible');
    });
  }
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }
  var revealTick = false;
  window.addEventListener('scroll', function () {
    if (revealTick) return;
    revealTick = true;
    window.requestAnimationFrame(function () { revealTick = false; revealPassed(); });
  }, { passive: true });
  revealPassed();

  /* ------------------------------------------------------------------
     4. 모달 공통 (약관 모달 · 라이트박스)
     ------------------------------------------------------------------ */
  var lastFocus = null;

  function openModal(m) {
    if (!m) return;
    lastFocus = document.activeElement;
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('modal-open');
    var focusable = m.querySelector('.modal-close, .lightbox-close, button, a[href]');
    if (focusable) setTimeout(function () { focusable.focus(); }, 40);
  }

  function closeModal(m) {
    if (!m) return;
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
    if (!$('.modal.is-open')) document.documentElement.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var closer = e.target.closest ? e.target.closest('[data-close]') : null;
    if (closer) {
      var m = closer.closest('.modal');
      if (m) closeModal(m);
    }
  });

  /* ------------------------------------------------------------------
     5. 약관 모달
     ------------------------------------------------------------------ */
  var legalModal = $('#legalModal');
  var legalTitle = $('#legalTitle');
  var legalSub = $('#legalSub');
  var legalBody = $('#legalBody');
  var LEGAL = {
    terms: { title: '이용약관', sub: '시행일 2026년 12월 31일', tpl: 'tpl-terms' },
    privacy: { title: '개인정보처리방침', sub: '시행일 2026년 12월 31일', tpl: 'tpl-privacy' },
    refund: { title: '환불 및 청약철회 규정', sub: '시행일 2026년 12월 31일', tpl: 'tpl-refund' }
  };

  function showLegal(key) {
    var cfg = LEGAL[key];
    if (!cfg || !legalModal || !legalBody) return;
    var tpl = document.getElementById(cfg.tpl);
    if (!tpl) return;
    legalTitle.textContent = cfg.title;
    legalSub.textContent = cfg.sub;
    legalBody.innerHTML = '';
    legalBody.appendChild(tpl.content.cloneNode(true));
    legalBody.scrollTop = 0;
    openModal(legalModal);
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-legal]') : null;
    if (trigger) {
      e.preventDefault();
      showLegal(trigger.getAttribute('data-legal'));
    }
  });

  /* ------------------------------------------------------------------
     6. 이미지 라이트박스 (미리보기 · 상세 안내)
     ------------------------------------------------------------------ */
  var lightbox = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var lbCount = $('#lbCount');
  var lbPrev = $('#lbPrev');
  var lbNext = $('#lbNext');
  var lbGroup = [];
  var lbIndex = 0;

  function renderLightbox() {
    if (!lbGroup.length) return;
    var btn = lbGroup[lbIndex];
    lbImg.src = btn.getAttribute('data-lightbox');
    lbImg.alt = btn.getAttribute('data-alt') || '';
    lbCap.textContent = btn.getAttribute('data-caption') || '';
    lbCount.textContent = (lbIndex + 1) + ' / ' + lbGroup.length;
    lightbox.classList.toggle('is-single', lbGroup.length < 2);
  }

  function openLightbox(btn) {
    if (!lightbox) return;
    var gallery = btn.getAttribute('data-gallery') || 'default';
    lbGroup = $$('[data-lightbox][data-gallery="' + gallery + '"]');
    lbIndex = lbGroup.indexOf(btn);
    if (lbIndex < 0) lbIndex = 0;
    renderLightbox();
    openModal(lightbox);
  }

  function stepLightbox(dir) {
    if (!lbGroup.length) return;
    lbIndex = (lbIndex + dir + lbGroup.length) % lbGroup.length;
    renderLightbox();
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-lightbox]') : null;
    if (trigger) {
      e.preventDefault();
      openLightbox(trigger);
    }
  });
  if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
  if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });

  document.addEventListener('keydown', function (e) {
    var open = $('.modal.is-open');
    if (!open) {
      if (e.key === 'Escape' && nav && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
      return;
    }
    if (e.key === 'Escape') {
      closeModal(open);
    } else if (open === lightbox) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    }
  });

  /* ------------------------------------------------------------------
     7. 주문서 (FormSubmit AJAX + 실패 시 복사/메일 폴백)
     ------------------------------------------------------------------ */
  var ORDER_EMAIL = 'hkvoice@naver.com';
  var FORM_AJAX_ENDPOINT = 'https://formsubmit.co/ajax/' + ORDER_EMAIL;
  var form = $('#orderForm');
  var resultBox = $('#orderResult');
  var submitBtn = $('#submitBtn');
  var formDefaultLabel = submitBtn ? submitBtn.textContent : '';

  function clean(v) {
    return (v == null ? '' : String(v)).trim();
  }

  function won(n) {
    var num = Number(n);
    if (!num) return '24,000원';
    return num.toLocaleString('ko-KR') + '원';
  }

  function readOrder() {
    var fd = new FormData(form);
    var sel = $('#f-product');
    var opt = sel && sel.options[sel.selectedIndex];
    var price = clean(opt ? opt.getAttribute('data-price') : '') || '24000';
    return {
      name: clean(fd.get('성함')),
      phone: clean(fd.get('연락처')),
      email: clean(fd.get('이메일')),
      depositor: clean(fd.get('입금자명')),
      message: clean(fd.get('문의메모')),
      product: clean(fd.get('주문 상품')),
      price: price,
      priceText: won(price),
      agree: fd.get('동의') ? '동의' : '미동의'
    };
  }

  function buildSummary(d) {
    return [
      '[보이스 게임 카드 100선 주문] 더소리 보이스 게임 카드 100선',
      '상품: ' + (d.product || '더소리 보이스 게임 카드 100선 단품 v1.2 확정판 · A4 121쪽 PDF · 24,000원'),
      '입금 금액: ' + d.priceText + (d.price === '24000' ? ' (VAT 포함)' : ''),
      '성함: ' + d.name,
      '연락처: ' + d.phone,
      'PDF 받을 이메일: ' + d.email,
      '입금자명: ' + (d.depositor || '성함과 동일'),
      '문의/응원 메모: ' + (d.message || '-'),
      '동의: 개인정보 수집·이용 및 디지털 콘텐츠 환불 규정 ' + d.agree
    ].join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  function makeButton(label, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + (cls || 'btn--gold');
    b.textContent = label;
    return b;
  }

  function renderResult(kind, summary, amount) {
    if (!resultBox) return;
    var amountText = amount || '24,000원';
    resultBox.hidden = false;
    resultBox.innerHTML = '';

    var card = document.createElement('div');
    card.className = 'result-card ' + (kind === 'ok' ? 'result-card--ok' : (kind === 'draft' ? 'result-card--draft' : 'result-card--fallback'));
    card.setAttribute('tabindex', '-1');

    var h = document.createElement('h3');
    h.textContent = kind === 'ok' ? '주문서가 접수되었습니다' : (kind === 'draft' ? '초안 미리보기 — 실제로 전송되지 않았습니다' : '자동 접수를 확인하지 못했습니다');
    card.appendChild(h);

    var p = document.createElement('p');
    if (kind === 'ok') {
      p.innerHTML = '주문서를 받았습니다. 아직 입금 전이라면 <strong>카카오뱅크 3333-05-9247477</strong>(예금주 홍승표)로 <strong>' + amountText + '</strong>을 입금해 주세요. 입금이 확인되면 <strong>24시간 이내</strong>에 신청하신 이메일로 PDF를 보내 드립니다.';
    } else if (kind === 'draft') {
      p.innerHTML = '이 페이지는 출시 전 <strong>초안 시안</strong>입니다. 주문서에 적으신 내용은 아래에 정리만 해 두었고, 어디에도 전송되지 않았습니다. 출시 후에는 <strong>카카오뱅크 3333-05-9247477</strong>(예금주 홍승표)로 ' + amountText + '을 입금하시고 이 주문서를 보내시면, 입금 확인 후 <strong>24시간 이내</strong>에 신청하신 이메일로 PDF를 보내 드립니다.';
    } else {
      p.innerHTML = '작성하신 주문 내용은 아래에 그대로 정리되어 있습니다. <strong>주문서 복사</strong>로 복사해 문자(<a href="sms:01052748963">010-5274-8963</a>)로 보내시거나, <strong>메일로 보내기</strong>로 ' + ORDER_EMAIL + '에 보내 주세요. 입금은 <strong>카카오뱅크 3333-05-9247477</strong>(예금주 홍승표)로 ' + amountText + '을 하시면 됩니다.';
    }
    card.appendChild(p);

    if (summary) {
      var pre = document.createElement('pre');
      pre.textContent = summary;
      card.appendChild(pre);
    }

    var actions = document.createElement('div');
    actions.className = 'result-actions';

    if (summary) {
      if (kind === 'ok') {
        var acctBtn = makeButton('계좌번호 복사', 'btn--gold');
        acctBtn.id = 'resultCopyAccountBtn';
        acctBtn.setAttribute('data-copy-account', '');
        acctBtn.innerHTML = '<span class="acct-copy-label">계좌번호 복사</span>';
        actions.appendChild(acctBtn);
      }
      var copyBtn = makeButton(kind === 'ok' ? '주문 내용 복사' : '주문서 복사', kind === 'ok' ? 'btn--burg' : 'btn--gold');
      copyBtn.id = 'copyOrderBtn';
      actions.appendChild(copyBtn);

      if (kind === 'fallback') {
        var subject = '[보이스 게임 카드 100선 주문] 더소리 보이스 게임 카드 100선';
        var mail = document.createElement('a');
        mail.className = 'btn btn--burg';
        mail.href = 'mailto:' + ORDER_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(summary);
        mail.textContent = '메일로 보내기';
        actions.appendChild(mail);

        var sms = document.createElement('a');
        sms.className = 'btn btn--burg';
        sms.href = 'sms:01052748963?body=' + encodeURIComponent(subject + '\n' + summary);
        sms.textContent = '문자로 보내기';
        actions.appendChild(sms);
      }
    }
    card.appendChild(actions);

    var toast = document.createElement('p');
    toast.className = 'result-toast';
    toast.setAttribute('role', 'status');
    card.appendChild(toast);

    var note = document.createElement('p');
    note.className = 'result-note';
    note.innerHTML = kind === 'ok'
      ? '입금자명이 성함과 다르면 031-556-8963 또는 hkvoice@naver.com으로 알려 주세요.'
      : (kind === 'draft'
        ? '초안 모드(DRAFT_MODE)에서는 어떤 내용도 외부로 전송되지 않습니다. 출시 확정 후 FormSubmit(hkvoice@naver.com)으로 전송되도록 app.js 한 줄만 바꾸면 됩니다.'
        : '휴대폰에서 [메일로 보내기]가 열리지 않으면 [주문서 복사] 후 문자로 보내 주세요.');
    card.appendChild(note);

    resultBox.appendChild(card);

    if (summary) {
      var copyHandler = function () {
        copyText(summary).then(function (ok) {
          toast.textContent = ok ? '주문서를 복사했습니다. 문자나 메일에 붙여 넣어 주세요.' : '복사가 되지 않았습니다. 위 내용을 길게 눌러 직접 복사해 주세요.';
          setTimeout(function () { toast.textContent = ''; }, 3500);
        });
      };
      var cb = card.querySelector('#copyOrderBtn');
      if (cb) cb.addEventListener('click', copyHandler);
    }

    card.focus({ preventScroll: true });
    if (card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function setBusy(busy) {
    if (!form) return;
    form.classList.toggle('is-busy', busy);
    if (submitBtn) {
      submitBtn.disabled = busy;
      submitBtn.textContent = busy ? '접수 중…' : formDefaultLabel;
    }
  }

  function handleOrderSubmit(e) {
    if (e) e.preventDefault();
    if (!form || typeof window.fetch !== 'function') return;
    if (!form.reportValidity()) return;

    var d = readOrder();
    var summary = buildSummary(d);

    if (DRAFT_MODE) {
      // 출시 전 초안: 실제 전송 없이 주문서 모양과 접수 안내만 미리 보여 준다.
      if (resultBox) resultBox.hidden = true;
      renderResult('draft', summary, d.priceText);
      return;
    }

    var payload = {
      _subject: '[보이스 게임 카드 100선 주문] 더소리 보이스 게임 카드 100선',
      _template: 'table',
      _captcha: 'false',
      _replyto: d.email,
      '상품': d.product || '더소리 보이스 게임 카드 100선 단품 v1.2 확정판 · A4 121쪽 PDF · 24,000원',
      '입금 금액': d.priceText + (d.price === '24000' ? ' (VAT 포함)' : ''),
      '성함': d.name,
      '연락처': d.phone,
      '이메일': d.email,
      '입금자명': d.depositor || '성함과 동일',
      '문의메모': d.message || '-',
      '동의': '개인정보 수집·이용 및 디지털 콘텐츠 환불 규정 ' + d.agree,
      '주문 페이지': 'https://imthesori-byte.github.io/-/voice-game-cards-100/'
    };

    setBusy(true);

    fetch(FORM_AJAX_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (json) {
        var ok = res.ok && json && (json.success === true || String(json.success).toLowerCase() === 'true');
        if (ok) {
          setBusy(false);
          renderResult('ok', summary, d.priceText);
          form.reset();
          syncFormAmount();
          if (submitBtn) submitBtn.textContent = '주문서 다시 보내기';
        } else {
          throw new Error(json && json.message ? json.message : ('HTTP ' + res.status));
        }
      });
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[order] FormSubmit AJAX 실패 — 폴백 표시:', err);
      setBusy(false);
      renderResult('fallback', summary, d.priceText);
    });
  }

  if (form) {
    form.addEventListener('submit', handleOrderSubmit);
  }

  /* 주문 상품(옵션)을 바꾸면 입금 금액 표시를 그 옵션 금액으로 맞춘다. */
  var productSelect = $('#f-product');
  var formAmount = $('#formAmount');
  function syncFormAmount() {
    if (!productSelect || !formAmount) return;
    var opt = productSelect.options[productSelect.selectedIndex];
    formAmount.textContent = won(opt ? opt.getAttribute('data-price') : '24000');
  }
  if (productSelect) productSelect.addEventListener('change', syncFormAmount);
  syncFormAmount();

  /* ------------------------------------------------------------------
     8. 입금 계좌번호 복사 (입금 계좌 카드 · 주문 접수 카드)
     ------------------------------------------------------------------ */
  var ACCOUNT_NUMBER = '3333-05-9247477';
  var ACCOUNT_LABEL = '카카오뱅크 3333-05-9247477 · 예금주 홍승표';

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-copy-account]') : null;
    if (!btn) return;
    e.preventDefault();
    var scope = btn.closest('.pay-box, .result-card');
    var toast = scope ? scope.querySelector('.acct-toast, .result-toast') : null;
    var label = btn.querySelector('.acct-copy-label');
    var original = label ? label.textContent : '';
    copyText(ACCOUNT_NUMBER).then(function (ok) {
      if (toast) {
        toast.textContent = ok
          ? '계좌번호를 복사했습니다 · ' + ACCOUNT_LABEL
          : '복사가 되지 않았습니다. 계좌번호 ' + ACCOUNT_NUMBER + '를 직접 적어 주세요.';
        setTimeout(function () { toast.textContent = ''; }, 3500);
      }
      if (ok && label) {
        label.textContent = '복사되었습니다';
        btn.classList.add('is-copied');
        setTimeout(function () { label.textContent = original; btn.classList.remove('is-copied'); }, 2000);
      }
    });
  });

  /* 자바스크립트를 켠 채 FormSubmit _next 로 돌아온 경우 (?sent=1) */
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('sent') === '1' && resultBox) {
      renderResult('ok', null);
    }
  } catch (err) { /* noop */ }

})();
