  <script>
  const AMAZON_TAG_RP = 'growwithpas0e-20';
  function buildAmazonUrlRP(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_RP;
  }
  const RP_AFFILIATES = [
    {
      title: 'GPS running watch',
      desc: 'Live pace on unmarked roads, so the split table is usable in training.',
      query: 'GPS running watch',
      image: '/assets/aff/gps-watch.svg',
    },
    {
      title: 'Running hydration vest',
      desc: 'Hands-free bottles for long runs and marathon pace practice.',
      query: 'running hydration vest',
      image: '/assets/aff/hydration-vest.svg',
    },
    {
      title: 'Electrolyte drink mix',
      desc: 'Sodium on hot or long efforts when water alone is not enough.',
      query: 'electrolyte drink mix packets',
      image: '/assets/aff/electrolytes.svg',
    },
    {
      title: 'Cushioned running socks',
      desc: 'Less blister risk when mileage and pace both go up.',
      query: 'cushioned running socks',
      image: '/assets/aff/running-socks.svg',
    },
  ];

  (function () {
    const state = {
      mode: 'pace',
      units: 'km',
      distanceKm: 5,
      timeSeconds: 1500,
      paceSecPerKm: 300,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[running-pace] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function displayDistance(km) {
      return state.units === 'mi' ? km / KM_PER_MILE : km;
    }

    function toKm(value) {
      return state.units === 'mi' ? value * KM_PER_MILE : value;
    }

    function readTimeSeconds() {
      const h = parseFloat($('rp-hours').value) || 0;
      const m = parseFloat($('rp-minutes').value) || 0;
      const s = parseFloat($('rp-seconds').value) || 0;
      return h * 3600 + m * 60 + s;
    }

    function readPaceSecPerKm() {
      const m = parseFloat($('rp-pace-min').value) || 0;
      const s = parseFloat($('rp-pace-sec').value) || 0;
      const perUnit = m * 60 + s;
      if (perUnit <= 0) return 0;
      return state.units === 'mi' ? perUnit / KM_PER_MILE : perUnit;
    }

    function updateModeDisplay() {
      const map = [
        ['rp-mode-pace', 'pace'],
        ['rp-mode-time', 'time'],
        ['rp-mode-dist', 'dist'],
      ];
      map.forEach(function (pair) {
        const active = state.mode === pair[1];
        $(pair[0]).className = 'px-3 py-1.5 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
        $(pair[0]).setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      $('rp-distance-row').classList.toggle('hidden', state.mode === 'dist');
      $('rp-time-row').classList.toggle('hidden', state.mode === 'time');
      $('rp-pace-row').classList.toggle('hidden', state.mode === 'pace');
      if (state.mode === 'pace') $('rp-primary-label').textContent = 'Pace';
      if (state.mode === 'time') $('rp-primary-label').textContent = 'Finish time';
      if (state.mode === 'dist') $('rp-primary-label').textContent = 'Distance';
    }

    function updateUnitDisplay() {
      const km = state.units === 'km';
      $('rp-unit-km').className = 'px-3 py-1.5 rounded-md transition-all ' + (km ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('rp-unit-mi').className = 'px-3 py-1.5 rounded-md transition-all ' + (!km ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('rp-distance-unit').textContent = km ? 'km' : 'mi';
      $('rp-pace-unit').textContent = km ? '/km' : '/mi';
    }

    function resetOutputs() {
      $('rp-primary').textContent = '--';
      $('rp-pace-km').textContent = '--';
      $('rp-pace-mi').textContent = '--';
      $('rp-kmh').textContent = '--';
      $('rp-mph').textContent = '--';
      $('rp-splits').innerHTML = '';
    }

    function renderSplits(distanceKm, paceSecPerKm) {
      const rows = raceSplitTable(distanceKm, paceSecPerKm, state.units);
      $('rp-splits').innerHTML = rows.map(function (row) {
        return '<tr class="border-b border-slate-100 dark:border-slate-800/50">' +
          '<td class="py-2">' + row.label + '</td>' +
          '<td class="py-2 tabular-nums">' + formatDuration(row.splitSeconds) + '</td>' +
          '<td class="py-2 tabular-nums">' + formatDuration(row.elapsedSeconds) + '</td>' +
        '</tr>';
      }).join('');
    }

    function showResult(distanceKm, timeSeconds, paceSecPerKm) {
      const paceKm = paceSecPerKm;
      const paceMi = paceSecPerKm * KM_PER_MILE;
      const speed = speedFromPace(paceSecPerKm);
      $('rp-pace-km').textContent = formatPace(paceKm);
      $('rp-pace-mi').textContent = formatPace(paceMi);
      $('rp-kmh').textContent = speed ? speed.kmh.toFixed(2) : '--';
      $('rp-mph').textContent = speed ? speed.mph.toFixed(2) : '--';
      if (state.mode === 'pace') {
        const shown = state.units === 'mi' ? paceMi : paceKm;
        $('rp-primary').textContent = formatPace(shown);
        $('rp-primary-unit').textContent = state.units === 'mi' ? '/mi' : '/km';
        $('rp-note').textContent = formatDuration(timeSeconds) + ' over ' + displayDistance(distanceKm).toFixed(2) + (state.units === 'mi' ? ' mi' : ' km');
      } else if (state.mode === 'time') {
        $('rp-primary').textContent = formatDuration(timeSeconds);
        $('rp-primary-unit').textContent = '';
        $('rp-note').textContent = 'Even pace ' + formatPace(state.units === 'mi' ? paceMi : paceKm) + (state.units === 'mi' ? ' /mi' : ' /km');
      } else {
        $('rp-primary').textContent = displayDistance(distanceKm).toFixed(2);
        $('rp-primary-unit').textContent = state.units === 'mi' ? 'mi' : 'km';
        $('rp-note').textContent = formatDuration(timeSeconds) + ' at ' + formatPace(state.units === 'mi' ? paceMi : paceKm) + (state.units === 'mi' ? ' /mi' : ' /km');
      }
      renderSplits(distanceKm, paceSecPerKm);
    }

    function compute() {
      let distanceKm;
      let timeSeconds;
      let paceSecPerKm;
      if (state.mode === 'pace') {
        distanceKm = toKm(parseFloat($('rp-distance').value) || 0);
        timeSeconds = readTimeSeconds();
        paceSecPerKm = paceSecondsPerKm(distanceKm, timeSeconds);
      } else if (state.mode === 'time') {
        distanceKm = toKm(parseFloat($('rp-distance').value) || 0);
        paceSecPerKm = readPaceSecPerKm();
        timeSeconds = finishTimeSeconds(distanceKm, paceSecPerKm);
      } else {
        timeSeconds = readTimeSeconds();
        paceSecPerKm = readPaceSecPerKm();
        distanceKm = distanceKmFromPace(timeSeconds, paceSecPerKm);
      }
      if (!distanceKm || !timeSeconds || !paceSecPerKm) {
        resetOutputs();
        return;
      }
      showResult(distanceKm, timeSeconds, paceSecPerKm);
    }

    function recompute() { compute(); }

    function renderAffiliates() {
      renderCompactAffiliates('rp-affiliate-row', RP_AFFILIATES, buildAmazonUrlRP);
    }

    function setMode(mode) {
      state.mode = mode;
      updateModeDisplay();
      recompute();
    }

    function setUnits(units) {
      if (units === state.units) return;
      const distEl = $('rp-distance');
      const dist = parseFloat(distEl.value);
      if (!isNaN(dist) && dist > 0) {
        distEl.value = units === 'mi' ? (dist / KM_PER_MILE).toFixed(4) : (dist * KM_PER_MILE).toFixed(3);
      }
      const paceMin = parseFloat($('rp-pace-min').value) || 0;
      const paceSec = parseFloat($('rp-pace-sec').value) || 0;
      const perUnit = paceMin * 60 + paceSec;
      if (perUnit > 0) {
        const converted = units === 'mi' ? perUnit * KM_PER_MILE : perUnit / KM_PER_MILE;
        $('rp-pace-min').value = Math.floor(converted / 60);
        $('rp-pace-sec').value = Math.round(converted % 60);
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_rp_units', units); } catch (e) {}
    }

    function applyRace(key) {
      const km = RACE_DISTANCES_KM[key];
      if (!km) return;
      $('rp-distance').value = displayDistance(km).toFixed(state.units === 'mi' ? 4 : 3);
      if (state.mode === 'dist') setMode('pace');
      recompute();
    }

    function init() {
      try {
        let savedUnits = 'km';
        try { savedUnits = localStorage.getItem('vd_rp_units') || 'km'; } catch (e) {}
        state.units = 'km';
        updateUnitDisplay();
        if (savedUnits === 'mi') setUnits('mi');
        updateModeDisplay();
        bindOne('rp-mode-pace', 'click', function () { setMode('pace'); });
        bindOne('rp-mode-time', 'click', function () { setMode('time'); });
        bindOne('rp-mode-dist', 'click', function () { setMode('dist'); });
        bindOne('rp-unit-km', 'click', function () { setUnits('km'); });
        bindOne('rp-unit-mi', 'click', function () { setUnits('mi'); });
        ['rp-distance', 'rp-hours', 'rp-minutes', 'rp-seconds', 'rp-pace-min', 'rp-pace-sec'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.rp-race-btn').forEach(function (b) {
          b.addEventListener('click', function () { applyRace(b.dataset.rpRace); });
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
        console.error('[running-pace] init failed:', err);
      }
    }

    init();
  })();
  </script>
