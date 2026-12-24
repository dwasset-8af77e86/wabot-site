/* ============================================================
   سكربت الموقع: القائمة، نسخ الأوامر، صفحة الأوامر، صفحة الحالة
   ============================================================ */

(function () {
  'use strict';

  /* ---------- القائمة على الموبايل ---------- */
  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    var links = document.getElementById('nav-links');
    if (!toggle || !links) return;

    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    links.addEventListener('click', function (event) {
      if (event.target.tagName === 'A') {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- الصفحة الحالية ---------- */
  function markCurrentPage() {
    var here = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(function (link) {
      var target = link.getAttribute('href');
      if (target === here) link.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- السنة في التذييل ---------- */
  function setYear() {
    var el = document.getElementById('year');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ---------- أزرار النسخ ---------- */
  function initCopyButtons() {
    document.querySelectorAll('.code').forEach(function (block) {
      var pre = block.querySelector('pre');
      if (!pre) return;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-btn';
      button.textContent = 'نسخ';
      button.addEventListener('click', function () {
        var text = pre.innerText;
        var done = function () {
          button.textContent = 'اتنسخ ✓';
          button.classList.add('copied');
          setTimeout(function () {
            button.textContent = 'نسخ';
            button.classList.remove('copied');
          }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else {
          fallback();
        }
        function fallback() {
          var area = document.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          try {
            document.execCommand('copy');
            done();
          } catch (err) {
            button.textContent = 'انسخ يدوي';
          }
          document.body.removeChild(area);
        }
      });
      block.appendChild(button);
    });
  }

  /* ---------- تطبيع النص العربي للبحث ---------- */
  function normalize(text) {
    return String(text || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670]/g, '')
      .replace(/[\u0640\u200B-\u200F\uFEFF]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  /* ---------- صفحة الأوامر ---------- */
  function initCommandsPage() {
    var grid = document.getElementById('commands-grid');
    if (!grid) return;

    var searchInput = document.getElementById('command-search');
    var chipsBox = document.getElementById('command-chips');
    var counter = document.getElementById('commands-count');
    var state = { commands: [], section: 'all', query: '' };

    function render() {
      var query = normalize(state.query);
      var visible = state.commands.filter(function (cmd) {
        if (state.section !== 'all' && cmd.section !== state.section) return false;
        if (!query) return true;
        var haystack = normalize([cmd.name, cmd.desc, (cmd.aliases || []).join(' '), cmd.usage].join(' '));
        return haystack.indexOf(query) !== -1;
      });

      if (counter) counter.textContent = visible.length + ' أمر';

      if (!visible.length) {
        grid.innerHTML = '<div class="empty">مفيش أمر مطابق للبحث. جرّب كلمة تانية أو اختار «الكل».</div>';
        return;
      }

      grid.innerHTML = visible
        .map(function (cmd) {
          var ownerOnly = (cmd.roles || []).indexOf('المالك') !== -1;
          var aliases = (cmd.aliases || []).length
            ? '<div class="cmd-meta"><span class="tag">أسماء بديلة: ' + cmd.aliases.join('، ') + '</span></div>'
            : '';
          return (
            '<article class="cmd-card">' +
            '<header><span class="cmd-name">.' + cmd.name + '</span>' +
            (ownerOnly ? '<span class="tag owner">للمالك فقط</span>' : '<span class="tag">' + (cmd.roles || []).join(' / ') + '</span>') +
            '</header>' +
            '<p>' + cmd.desc + '</p>' +
            '<div class="cmd-usage">' + cmd.usage + '</div>' +
            aliases +
            '</article>'
          );
        })
        .join('');
    }

    fetch('commands.json', { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('تعذر تحميل الأوامر');
        return response.json();
      })
      .then(function (data) {
        state.commands = data.commands || [];
        grid.innerHTML = '';
        render();

        if (chipsBox) {
          var chips = [{ id: 'all', title: 'الكل', emoji: '✨' }].concat(data.sections || []);
          chipsBox.innerHTML = chips
            .map(function (section) {
              return (
                '<button class="chip" type="button" data-section="' + section.id + '" aria-pressed="' +
                (section.id === 'all' ? 'true' : 'false') + '">' +
                (section.emoji ? section.emoji + ' ' : '') + section.title +
                '</button>'
              );
            })
            .join('');

          chipsBox.addEventListener('click', function (event) {
            var button = event.target.closest('.chip');
            if (!button) return;
            state.section = button.getAttribute('data-section');
            chipsBox.querySelectorAll('.chip').forEach(function (chip) {
              chip.setAttribute('aria-pressed', chip === button ? 'true' : 'false');
            });
            render();
          });
        }
      })
      .catch(function () {
        grid.innerHTML = '<div class="empty">تعذر تحميل قائمة الأوامر. افتح الصفحة من السيرفر أو من GitHub Pages.</div>';
      });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.query = searchInput.value;
        render();
      });
    }
  }

  /* ---------- صفحة الحالة ---------- */
  function initStatusPage() {
    var card = document.getElementById('status-card');
    if (!card) return;

    var dot = document.getElementById('status-dot');
    var label = document.getElementById('status-label');
    var detail = document.getElementById('status-detail');
    var fields = {
      uptime: document.getElementById('status-uptime'),
      version: document.getElementById('status-version'),
      commands: document.getElementById('status-commands'),
      checked: document.getElementById('status-checked'),
      database: document.getElementById('status-database'),
    };
    var input = document.getElementById('status-api');
    var refresh = document.getElementById('status-refresh');

    var params = new URLSearchParams(location.search);
    var stored = null;
    try {
      stored = localStorage.getItem('wabot-status-api');
    } catch (err) {
      stored = null;
    }
    var endpoint = params.get('api') || stored || 'status.json';
    if (input) input.value = params.get('api') || stored || '';

    function setState(kind, title, message) {
      if (dot) dot.className = 'dot ' + kind;
      if (label) label.textContent = title;
      if (detail) detail.textContent = message || '';
    }

    function formatUptime(seconds) {
      var s = Number(seconds || 0);
      if (!s) return '—';
      var days = Math.floor(s / 86400);
      var hours = Math.floor((s % 86400) / 3600);
      var minutes = Math.floor((s % 3600) / 60);
      var parts = [];
      if (days) parts.push(days + ' يوم');
      if (hours) parts.push(hours + ' ساعة');
      if (!days) parts.push(minutes + ' دقيقة');
      return parts.join(' و ');
    }

    function load(url) {
      setState('', 'بجيب الحالة...', '');
      fetch(url, { cache: 'no-store' })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .then(function (data) {
          if (data.ok === null || data.status === 'unknown') {
            setState('offline', 'مافيش بيانات حديثة', 'شغّل البوت على جهازك وسيرفر الحالة، أو حدّد رابط الحالة فوق.');
          } else if (data.ok) {
            setState('online', 'البوت شغال', 'متصل بواتساب ومستعد للرد.');
          } else {
            setState('offline', 'البوت متوقف', 'السيرفر شغال لكن الاتصال بواتساب مش متوصل.');
          }
          if (fields.uptime) fields.uptime.textContent = formatUptime(data.uptimeSeconds);
          if (fields.version) fields.version.textContent = data.version || '—';
          if (fields.commands) fields.commands.textContent = data.commandsHandled != null ? String(data.commandsHandled) : '—';
          if (fields.database) fields.database.textContent = data.database === 'sqlite' ? 'SQLite' : data.database || '—';
          if (fields.checked) {
            fields.checked.textContent = data.checkedAt ? new Date(data.checkedAt).toLocaleString('ar-EG') : '—';
          }
        })
        .catch(function () {
          setState('offline', 'مش قادر أوصل للحالة', 'الرابط: ' + url + ' — اتأكد إن سيرفر الحالة شغال والرابط صح.');
        });
    }

    if (refresh && input) {
      refresh.addEventListener('click', function () {
        var value = input.value.trim();
        try {
          if (value) localStorage.setItem('wabot-status-api', value);
          else localStorage.removeItem('wabot-status-api');
        } catch (err) {
          /* المتصفح ممكن يمنع التخزين */
        }
        load(value || 'status.json');
      });
    }

    load(endpoint);
    setInterval(function () {
      load(endpoint);
    }, 60000);
  }

  /* ---------- الإصدار في التذييل ---------- */
  function setVersion() {
    var el = document.getElementById('site-version');
    if (!el) return;
    fetch('site.json', { cache: 'no-store' })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        if (data && data.version) el.textContent = data.version;
      })
      .catch(function () {
        /* نسيبه زي ما هو */
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initNav();
    markCurrentPage();
    setYear();
    initCopyButtons();
    initCommandsPage();
    initStatusPage();
    setVersion();
  });
})();
