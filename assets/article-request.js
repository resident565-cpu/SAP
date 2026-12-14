
/* Article sidebar request form: same Web3Forms endpoint, fields and validation flow as the homepage form. */
(function () {
  'use strict';
  document.querySelectorAll('form[data-article-order-form]').forEach(function (form) {
    if (form.dataset.initialized === 'true') return;
    form.dataset.initialized = 'true';

    var phoneInput = form.querySelector('input[name="phone"]');
    var emailInput = form.querySelector('input[name="email"]');
    var messageInput = form.querySelector('textarea[name="message"]');
    var categoryInput = form.querySelector('select[name="category"]');
    var consentInput = form.querySelector('input[name="consent"]');
    var submitBtn = form.querySelector('button[type="submit"]');
    var hint = form.querySelector('.article-form-hint');
    var fallback = form.querySelector('.article-mail-fallback');
    var success = form.parentElement.querySelector('.article-request-success');
    var againBtn = success && success.querySelector('.article-again');
    var subjectInput = form.querySelector('input[name="subject"]');
    var pageUrlInput = form.querySelector('input[name="page_url"]');
    var pageTitleInput = form.querySelector('input[name="page_title"]');
    if (!phoneInput || !emailInput || !messageInput || !categoryInput || !consentInput || !submitBtn || !hint || !fallback || !success) return;

    /* Custom dark category menu. The native select remains the submitted form control.
       A body-level fixed panel avoids clipping inside the scrollable sidebar card. */
    var categoryField = categoryInput.closest('.article-form-field') || categoryInput.parentElement;
    var categoryLabel = categoryField && categoryField.querySelector('label');
    var categoryTrigger = document.createElement('button');
    categoryTrigger.type = 'button';
    categoryTrigger.className = 'article-category-trigger';
    categoryTrigger.id = categoryInput.id ? categoryInput.id + '-trigger' : 'article-category-trigger-' + Math.random().toString(36).slice(2);
    categoryTrigger.setAttribute('role', 'combobox');
    categoryTrigger.setAttribute('aria-haspopup', 'listbox');
    categoryTrigger.setAttribute('aria-expanded', 'false');
    categoryTrigger.setAttribute('aria-controls', categoryTrigger.id + '-listbox');
    categoryTrigger.innerHTML = '<span class="article-category-value"></span><span class="article-category-chevron" aria-hidden="true"></span>';
    var categoryValue = categoryTrigger.querySelector('.article-category-value');
    var categoryMenu = null;
    var categoryOpen = false;
    var categoryActiveIndex = Math.max(0, categoryInput.selectedIndex);
    var categoryOptionButtons = [];

    function syncCategoryTrigger() {
      var selected = categoryInput.options[categoryInput.selectedIndex];
      categoryValue.textContent = selected ? selected.textContent : 'Выберите категорию';
      categoryTrigger.setAttribute('aria-label', (categoryLabel ? categoryLabel.textContent.trim() + ': ' : '') + categoryValue.textContent);
      categoryActiveIndex = Math.max(0, categoryInput.selectedIndex);
      if (categoryMenu) updateCategoryOptions();
    }
    function updateCategoryOptions() {
      if (!categoryMenu) return;
      categoryOptionButtons.forEach(function (button, index) {
        var selected = index === categoryInput.selectedIndex;
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-selected', selected ? 'true' : 'false');
        button.tabIndex = index === categoryActiveIndex ? 0 : -1;
      });
    }
    function positionCategoryMenu() {
      if (!categoryMenu || !categoryOpen) return;
      var card = categoryInput.closest('.quick-request') || categoryField;
      var rect = (card || categoryTrigger).getBoundingClientRect();
      var margin = 12;
      var width = Math.min(rect.width, window.innerWidth - margin * 2);
      var left = Math.max(margin, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - margin));
      var menuHeight = categoryMenu.offsetHeight;
      var triggerRect = categoryTrigger.getBoundingClientRect();
      var below = window.innerHeight - triggerRect.bottom - 12;
      var above = triggerRect.top - 12;
      var placeAbove = below < Math.min(menuHeight, 180) && above > below;
      var available = Math.max(120, placeAbove ? above : below);
      categoryMenu.style.left = left + 'px';
      categoryMenu.style.width = width + 'px';
      categoryMenu.style.maxHeight = Math.min(menuHeight, available) + 'px';
      categoryMenu.style.top = (placeAbove ? Math.max(8, triggerRect.top - Math.min(menuHeight, available) - 8) : triggerRect.bottom + 8) + 'px';
    }
    function closeCategoryMenu(returnFocus) {
      if (!categoryOpen) return;
      categoryOpen = false;
      categoryTrigger.setAttribute('aria-expanded', 'false');
      categoryTrigger.classList.remove('is-open');
      if (categoryMenu) categoryMenu.remove();
      categoryMenu = null;
      categoryOptionButtons = [];
      if (returnFocus) categoryTrigger.focus();
    }
    function openCategoryMenu() {
      if (categoryOpen) return;
      categoryOpen = true;
      categoryActiveIndex = Math.max(0, categoryInput.selectedIndex);
      categoryMenu = document.createElement('div');
      categoryMenu.className = 'article-category-menu';
      categoryMenu.id = categoryTrigger.id + '-listbox';
      categoryMenu.setAttribute('role', 'listbox');
      categoryMenu.setAttribute('aria-label', categoryLabel ? categoryLabel.textContent.trim() : 'Категория запроса');
      Array.prototype.forEach.call(categoryInput.options, function (option, index) {
        var item = document.createElement('button');
        item.type = 'button';
        item.className = 'article-category-option';
        item.textContent = option.textContent;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', index === categoryInput.selectedIndex ? 'true' : 'false');
        item.addEventListener('mouseenter', function () { categoryActiveIndex = index; updateCategoryOptions(); });
        item.addEventListener('click', function () {
          categoryInput.selectedIndex = index;
          categoryInput.dispatchEvent(new Event('change', { bubbles: true }));
          syncCategoryTrigger();
          closeCategoryMenu(true);
        });
        categoryMenu.appendChild(item);
        categoryOptionButtons.push(item);
      });
      document.body.appendChild(categoryMenu);
      categoryTrigger.setAttribute('aria-expanded', 'true');
      categoryTrigger.classList.add('is-open');
      updateCategoryOptions();
      positionCategoryMenu();
      var active = categoryOptionButtons[categoryActiveIndex];
      if (active) active.focus({ preventScroll: true });
    }
    function moveCategoryActive(delta) {
      categoryActiveIndex = Math.max(0, Math.min(categoryOptionButtons.length - 1, categoryActiveIndex + delta));
      updateCategoryOptions();
      var active = categoryOptionButtons[categoryActiveIndex];
      if (active) { active.focus(); active.scrollIntoView({ block: 'nearest' }); }
    }
    categoryInput.classList.add('article-category-native-hidden');
    categoryInput.setAttribute('aria-hidden', 'true');
    categoryInput.tabIndex = -1;
    categoryInput.insertAdjacentElement('afterend', categoryTrigger);
    if (categoryLabel) categoryLabel.htmlFor = categoryTrigger.id;
    syncCategoryTrigger();
    categoryTrigger.addEventListener('click', function () {
      if (categoryOpen) closeCategoryMenu(false); else openCategoryMenu();
    });
    categoryTrigger.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openCategoryMenu(); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); openCategoryMenu(); moveCategoryActive(-1); }
    });
    document.addEventListener('keydown', function (event) {
      if (!categoryOpen) return;
      if (event.key === 'Escape') { event.preventDefault(); closeCategoryMenu(true); }
      else if (event.key === 'ArrowDown') { event.preventDefault(); moveCategoryActive(1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); moveCategoryActive(-1); }
      else if (event.key === 'Home') { event.preventDefault(); categoryActiveIndex = 0; updateCategoryOptions(); categoryOptionButtons[0].focus(); }
      else if (event.key === 'End') { event.preventDefault(); categoryActiveIndex = categoryOptionButtons.length - 1; updateCategoryOptions(); categoryOptionButtons[categoryActiveIndex].focus(); }
      else if (event.key === 'Enter' && categoryOptionButtons[categoryActiveIndex]) { event.preventDefault(); categoryOptionButtons[categoryActiveIndex].click(); }
    });
    document.addEventListener('pointerdown', function (event) {
      if (categoryOpen && !categoryMenu.contains(event.target) && !categoryTrigger.contains(event.target)) closeCategoryMenu(false);
    });
    window.addEventListener('resize', positionCategoryMenu);
    window.addEventListener('scroll', function () { if (categoryOpen) positionCategoryMenu(); }, true);

    var idleHint = hint.textContent;
    var touched = false;
    var sending = false;
    var lastPhoneDigits = '';
    var baseSubject = 'Новая заявка с сайта САП';
    var title = pageTitleInput ? pageTitleInput.value : document.title;
    if (pageUrlInput) pageUrlInput.value = window.location.href;

    function extractPhoneDigits(raw) {
      var d = raw.replace(/\D/g, '');
      d = d.replace(/^7/, '');
      if (d[0] === '8' && (d.length >= 11 || d[1] === '9')) d = d.substring(1);
      return d.substring(0, 10);
    }
    function digitsBeforeCaret(raw, caret) {
      var c = raw.substring(0, caret).replace(/\D/g, '').length;
      if (raw.trim().startsWith('+7')) c--;
      return Math.max(0, c);
    }
    function caretAfterDigit(out, k) {
      if (!out) return 0;
      if (k <= 0) return 4;
      var c = 0;
      for (var i = 4; i < out.length; i++) {
        if (/\d/.test(out[i]) && ++c === k) return i + 1;
      }
      return out.length;
    }
    function formatPhone(d) {
      if (!d) return '';
      var out = '+7 (' + d.substring(0, 3);
      if (d.length > 3) out += ') ' + d.substring(3, 6);
      if (d.length > 6) out += '-' + d.substring(6, 8);
      if (d.length > 8) out += '-' + d.substring(8, 10);
      return out;
    }
    function setSubject() {
      var cat = categoryInput.value;
      subjectInput.value = baseSubject + (cat ? ' — ' + cat : '') + ' — ' + title;
    }
    function updateFallback() {
      var phone = phoneInput.value || '—';
      var email = emailInput.value.trim() || '—';
      var cat = categoryInput.value || 'Не выбрано';
      var body = 'Статья: ' + title + '\nСтраница: ' + window.location.href +
        '\nТелефон: ' + phone + '\nEmail: ' + email +
        '\nКатегория: ' + cat + '\n\nЗапрос:\n' + messageInput.value.trim();
      var subject = 'Заявка с сайта САП — ' + title + (categoryInput.value ? ' — ' + categoryInput.value : '');
      fallback.href = 'mailto:sales@specagropartner.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    }
    function validate() {
      var emailTrim = emailInput.value.trim();
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailTrim);
      var phoneRaw = phoneInput.value.replace(/\D/g, '');
      var phoneOk = phoneRaw.length === 11;
      var phonePartial = phoneRaw.length > 0 && !phoneOk;
      var emailBad = emailTrim.length > 0 && !emailOk;
      var messageOk = messageInput.value.trim().length > 0;
      var consentOk = consentInput.checked;
      var contactOk = (phoneOk || emailOk) && !phonePartial && !emailBad;
      var valid = messageOk && contactOk && consentOk;

      if (valid) {
        hint.textContent = 'Всё готово — нажмите «Отправить запрос».';
        hint.classList.remove('is-warn');
        hint.classList.add('is-ok');
      } else if (!touched) {
        hint.textContent = idleHint;
        hint.classList.remove('is-warn', 'is-ok');
      } else {
        var parts = [];
        if (!messageOk) parts.push('опишите запрос');
        if (!contactOk) {
          if (phonePartial) parts.push('завершите ввод телефона (или очистите поле)');
          else if (emailBad) parts.push('проверьте email (или очистите поле)');
          else parts.push('укажите телефон или email');
        }
        if (!consentOk) parts.push('примите согласие на обработку данных');
        hint.textContent = 'Для отправки: ' + parts.join(', ') + '.';
        hint.classList.add('is-warn');
        hint.classList.remove('is-ok');
      }
      submitBtn.disabled = !valid || sending;
      return valid;
    }
    function touch() { touched = true; validate(); }

    phoneInput.addEventListener('input', function (e) {
      var raw = phoneInput.value;
      var caret = phoneInput.selectionStart == null ? raw.length : phoneInput.selectionStart;
      var atEnd = caret >= raw.length;
      var digits = extractPhoneDigits(raw);
      var k = digitsBeforeCaret(raw, caret);
      if (e.inputType === 'deleteContentBackward' && digits === lastPhoneDigits && k > 0) {
        digits = digits.substring(0, k - 1) + digits.substring(k);
        k -= 1;
      }
      if (e.inputType === 'deleteContentForward' && digits === lastPhoneDigits && k < digits.length) {
        digits = digits.substring(0, k) + digits.substring(k + 1);
      }
      var out = formatPhone(digits);
      phoneInput.value = out;
      lastPhoneDigits = digits;
      if (document.activeElement === phoneInput) {
        var pos = atEnd ? out.length : caretAfterDigit(out, k);
        phoneInput.setSelectionRange(pos, pos);
      }
      touch();
    });
    emailInput.addEventListener('input', touch);
    messageInput.addEventListener('input', touch);
    consentInput.addEventListener('change', touch);
    categoryInput.addEventListener('change', function () {
      syncCategoryTrigger();
      var option = categoryInput.options[categoryInput.selectedIndex];
      var placeholders = {
        'Запчасти для спецтехники':'Укажите технику (марка, модель, год), название и артикул детали, количество...',
        'Масла и смазочные материалы':'Укажите тип и вязкость масла или смазки, объём, тару и количество...',
        'Подшипники и подшипниковые узлы':'Укажите обозначение подшипника, бренд, если важен, и количество...',
        'Приводные ремни':'Укажите тип и маркировку ремня, количество...',
        'Сальники и манжеты':'Укажите размеры (внутренний × наружный диаметр × высота) или артикул, количество...',
        'Фильтрующие элементы':'Укажите тип фильтра, марку техники или артикул и количество...'
      };
      messageInput.placeholder = placeholders[categoryInput.value] || 'Введите наименования, артикулы или необходимые параметры...';
      setSubject();
      touch();
    });
    fallback.addEventListener('click', updateFallback);

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (sending) return;
      touched = true;
      if (!validate()) return;
      sending = true;
      fallback.hidden = true;
      var originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      submitBtn.textContent = 'Отправляем…';
      setSubject();
      if (pageUrlInput) pageUrlInput.value = window.location.href;
      try {
        var response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        });
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok || !data.success) throw new Error('Не удалось отправить заявку');
        form.style.display = 'none';
        success.style.display = 'flex';
        if (typeof window.ym === 'function') window.ym(114277704, 'reachGoal', 'form_submit');
      } catch (err) {
        submitBtn.classList.remove('is-loading');
        submitBtn.textContent = originalText;
        hint.textContent = 'Не удалось отправить. Попробуйте отправить запрос письмом или позвоните: +7-920-968-01-28.';
        hint.classList.add('is-warn');
        hint.classList.remove('is-ok');
        fallback.hidden = false;
      } finally {
        sending = false;
        validate();
      }
    });
    if (againBtn) {
      againBtn.addEventListener('click', function () {
        form.reset();
        fallback.hidden = true;
        lastPhoneDigits = '';
        success.style.display = 'none';
        form.style.display = '';
        touched = false;
        hint.textContent = idleHint;
        hint.classList.remove('is-warn', 'is-ok');
        submitBtn.classList.remove('is-loading');
        submitBtn.textContent = 'Отправить запрос';
        setSubject();
        validate();
      });
    }
    setSubject();
    validate();
  });
})();
