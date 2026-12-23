  <script>
  const AMAZON_TAG_SL = 'growwithpas0e-20';
  function buildAmazonUrlSL(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_SL;
  }
  const SLEEP_AFFILIATES = [
    {
      title: 'Contoured blackout sleep mask',
      desc: 'Blocks light so the planned bedtime is closer to actual sleep onset.',
      query: 'contoured blackout sleep mask',
      image: '/assets/aff/sleep-mask.svg',
    },
    {
      title: 'White noise sound machine',
      desc: 'Masks street and hallway noise that stretches fall-asleep time.',
      query: 'white noise sound machine sleep',
      image: '/assets/aff/white-noise.svg',
    },
    {
      title: 'Magnesium glycinate',
      desc: 'A common evening mineral some adults use as part of a wind-down routine.',
      query: 'magnesium glycinate',
      image: '/assets/aff/magnesium.svg',
    },
    {
      title: 'Sunrise alarm clock',
      desc: 'Light ramp before the wake time, useful when the room stays dark.',
      query: 'sunrise alarm clock wake up light',
      image: '/assets/aff/sunrise-alarm.svg',
    },
  ];

  (function () {
    const state = {
      mode: 'wake',
      clock: '07:00',
      latency: 15,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[sleep] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function nowMinutes() {
      const d = new Date();
      return d.getHours() * 60 + d.getMinutes();
    }

    function updateModeDisplay() {
      const modes = [
        ['sl-mode-wake', 'wake'],
        ['sl-mode-bed', 'bed'],
        ['sl-mode-now', 'now'],
      ];
      modes.forEach(function (pair) {
        const active = state.mode === pair[1];
        $(pair[0]).className = 'px-3 py-1.5 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
        $(pair[0]).setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      const now = state.mode === 'now';
      $('sl-time-row').classList.toggle('hidden', now);
      $('sl-now-note').classList.toggle('hidden', !now);
      $('sl-time-label').textContent = state.mode === 'bed' ? 'Bedtime' : 'Wake-up time';
      if (now) $('sl-now-clock').textContent = minutesToClock(nowMinutes()).label;
    }

    function optionCard(opt, mode) {
      const rec = opt.recommended;
      const wrap = rec
        ? 'rounded-xl border-2 border-brand-500 bg-brand-50 dark:bg-brand-900/20 p-4'
        : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4';
      const hoursLabel = opt.hours % 1 === 0 ? opt.hours.toFixed(0) : opt.hours.toFixed(1);
      let primary;
      let secondary;
      if (mode === 'wake') {
        primary = 'Bed at ' + opt.bedtime.label;
        secondary = 'Wake ' + opt.wake.label;
      } else {
        primary = 'Wake at ' + opt.wake.label;
        secondary = 'Bed ' + opt.bedtime.label;
      }
      return '<div class="' + wrap + '">' +
        '<div class="flex items-center justify-between gap-2 mb-1">' +
          '<p class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">' + opt.cycles + ' cycles · ' + hoursLabel + ' h</p>' +
          (rec ? '<span class="text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300">Recommended</span>' : '') +
        '</div>' +
        '<p class="text-lg font-bold tabular-nums">' + primary + '</p>' +
        '<p class="text-xs text-slate-500 dark:text-slate-400 mt-1">' + secondary + '</p>' +
      '</div>';
    }

    function compute() {
      const latency = parseFloat($('sl-latency').value);
      state.latency = isNaN(latency) ? 15 : latency;
      state.clock = $('sl-time').value || '07:00';
      const clockMin = parseClockToMinutes(state.clock);
      const plan = sleepCyclePlan(state.mode, clockMin, state.latency, nowMinutes());
      const box = $('sl-options');
      if (!plan.length) {
        box.innerHTML = '';
        $('sl-primary').textContent = '--';
        return;
      }
      box.innerHTML = plan.map(function (opt) { return optionCard(opt, state.mode); }).join('');
      const rec = plan.filter(function (o) { return o.recommended; })[0] || plan[0];
      if (state.mode === 'wake') {
        $('sl-primary').textContent = rec.bedtime.label;
        $('sl-primary-note').textContent = 'Go to bed for 5 cycles, wake at ' + rec.wake.label;
        $('sl-secondary').textContent = rec.hours + ' hours of sleep plus ' + rec.fallAsleepMin + ' min to fall asleep.';
      } else {
        $('sl-primary').textContent = rec.wake.label;
        $('sl-primary-note').textContent = 'Wake after 5 cycles from ' + rec.bedtime.label;
        $('sl-secondary').textContent = rec.hours + ' hours of sleep plus ' + rec.fallAsleepMin + ' min to fall asleep.';
      }
      if (state.mode === 'now') $('sl-now-clock').textContent = minutesToClock(nowMinutes()).label;
    }

    function recompute() { compute(); }

    function renderAffiliates() {
      renderCompactAffiliates('sl-affiliate-row', SLEEP_AFFILIATES, buildAmazonUrlSL);
    }

    function setMode(mode) {
      state.mode = mode;
      if (mode === 'bed' && (!$('sl-time').value || $('sl-time').value === '07:00')) {
        $('sl-time').value = '23:00';
      }
      if (mode === 'wake' && $('sl-time').value === '23:00') {
        $('sl-time').value = '07:00';
      }
      updateModeDisplay();
      recompute();
    }

    function init() {
      try {
        updateModeDisplay();
        bindOne('sl-mode-wake', 'click', function () { setMode('wake'); });
        bindOne('sl-mode-bed', 'click', function () { setMode('bed'); });
        bindOne('sl-mode-now', 'click', function () { setMode('now'); });
        ['sl-time', 'sl-latency'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) themeBtn.addEventListener('click', function () {
          document.documentElement.classList.toggle('dark');
          try {
            const p = JSON.parse(localStorage.getItem('vd_prefs')) || {};
            p.theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
            localStorage.setItem('vd_prefs', JSON.stringify(p));
          } catch (e) {}
        });
        const yearEl = document.getElementById('year');
        if (yearEl) yearEl.textContent = new Date().getFullYear();
        recompute();
        renderAffiliates();
      } catch (err) {
        console.error('[sleep] init failed:', err);
      }
    }

    init();
  })();
  </script>
