  <script>
  const AMAZON_TAG_VO = 'growwithpas0e-20';
  function buildAmazonUrlVO(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_VO;
  }
  const VO2_AFFILIATES = [
    {
      title: 'Chest strap heart rate monitor',
      desc: 'More stable than a wrist sensor for Rockport finish HR and zone work.',
      query: 'chest strap heart rate monitor',
      image: '/assets/aff/chest-strap.svg',
    },
    {
      title: 'GPS fitness watch',
      desc: 'Distance for the Cooper run and pace feedback on interval days.',
      query: 'GPS fitness watch',
      image: '/assets/aff/gps-watch.svg',
    },
    {
      title: 'Jump rope with interval timer',
      desc: 'Simple VO2-style intervals when you cannot get to a track.',
      query: 'jump rope interval timer',
      image: '/assets/aff/jump-rope.svg',
    },
    {
      title: 'Electrolyte drink mix',
      desc: 'Useful after a hard Cooper effort or a long zone-2 session in heat.',
      query: 'electrolyte drink mix packets',
      image: '/assets/aff/electrolytes.svg',
    },
  ];

  (function () {
    const state = {
      mode: 'cooper',
      units: 'imperial',
      gender: 'male',
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[vo2-max] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function updateModeDisplay() {
      const map = [
        ['vo-mode-cooper', 'cooper'],
        ['vo-mode-rockport', 'rockport'],
        ['vo-mode-rhr', 'rhr'],
      ];
      map.forEach(function (pair) {
        const active = state.mode === pair[1];
        $(pair[0]).className = 'px-3 py-1.5 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
        $(pair[0]).setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      $('vo-cooper-fields').classList.toggle('hidden', state.mode !== 'cooper');
      $('vo-rockport-fields').classList.toggle('hidden', state.mode !== 'rockport');
      $('vo-rhr-fields').classList.toggle('hidden', state.mode !== 'rhr');
      $('vo-rest-optional').classList.toggle('hidden', state.mode === 'rhr');
    }

    function updateUnitDisplay() {
      const metric = state.units === 'metric';
      $('vo-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (!metric ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('vo-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (metric ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('vo-cooper-unit').textContent = metric ? 'km' : 'miles';
      $('vo-weight-unit').textContent = metric ? 'kg' : 'lb';
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.vo-gender-btn').forEach(function (b) {
        const active = b.dataset.voGender === state.gender;
        b.className = 'vo-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function currentHrMax(age) {
      const typed = parseFloat($('vo-hrmax').value);
      if (!isNaN(typed) && typed > 0) return typed;
      return estimatedMaxHrTanaka(age);
    }

    function currentRestHr() {
      if (state.mode === 'rhr') return parseFloat($('vo-rhr').value) || 0;
      return parseFloat($('vo-rest-hr').value) || 0;
    }

    function renderZones(age) {
      const hrMax = currentHrMax(age);
      const hrRest = currentRestHr();
      const zones = heartRateZones(hrMax, hrRest);
      $('vo-zones').innerHTML = zones.map(function (z) {
        return '<tr class="border-b border-slate-100 dark:border-slate-800/50">' +
          '<td class="py-2">' + z.name + '</td>' +
          '<td class="py-2 tabular-nums">' + z.low + ' to ' + z.high + ' bpm</td>' +
        '</tr>';
      }).join('');
    }

    function resetOutputs() {
      $('vo-value').textContent = '--';
      $('vo-rating').textContent = 'Enter test results';
      $('vo-zones').innerHTML = '';
    }

    function compute() {
      const age = parseFloat($('vo-age').value) || 0;
      let vo2 = null;
      let note = '';
      if (state.mode === 'cooper') {
        const dist = parseFloat($('vo-cooper-dist').value) || 0;
        const meters = state.units === 'metric' ? dist * 1000 : dist * 1609.344;
        vo2 = vo2Cooper12Min(meters);
        note = 'Cooper 12-minute run estimate.';
      } else if (state.mode === 'rockport') {
        const w = parseFloat($('vo-weight').value) || 0;
        const weightLb = state.units === 'metric' ? kgToLb(w) : w;
        const timeMin = (parseFloat($('vo-walk-min').value) || 0) + (parseFloat($('vo-walk-sec').value) || 0) / 60;
        const hr = parseFloat($('vo-walk-hr').value) || 0;
        vo2 = vo2RockportWalk(weightLb, age, state.gender, timeMin, hr);
        note = 'Rockport 1-mile walk estimate.';
      } else {
        const rhr = parseFloat($('vo-rhr').value) || 0;
        vo2 = vo2UthRatio(currentHrMax(age), rhr, state.gender);
        note = 'Uth resting-heart-rate estimate.';
      }
      if (vo2 == null || vo2 < 10 || vo2 > 90 || age < 18) {
        resetOutputs();
        renderZones(age);
        return;
      }
      const rating = vo2FitnessRating(vo2, age, state.gender);
      $('vo-value').textContent = vo2.toFixed(1);
      $('vo-rating').textContent = rating ? rating.label + ' for ' + rating.band + ', ' + state.gender : '--';
      $('vo-note').textContent = note;
      renderZones(age);
    }

    function recompute() { compute(); }

    function renderAffiliates() {
      renderCompactAffiliates('vo-affiliate-row', VO2_AFFILIATES, buildAmazonUrlVO);
    }

    function setMode(mode) {
      state.mode = mode;
      updateModeDisplay();
      recompute();
    }

    function setUnits(units) {
      if (units === state.units) return;
      const distEl = $('vo-cooper-dist');
      const dist = parseFloat(distEl.value);
      if (!isNaN(dist) && dist > 0) {
        distEl.value = units === 'metric' ? (dist * 1.609344).toFixed(2) : (dist / 1.609344).toFixed(2);
      }
      const wEl = $('vo-weight');
      const w = parseFloat(wEl.value);
      if (!isNaN(w) && w > 0) {
        wEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_vo_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_vo_units') || 'imperial'; } catch (e) {}
        state.units = 'imperial';
        updateUnitDisplay();
        updateModeDisplay();
        updateGenderDisplay();
        if (savedUnits === 'metric') setUnits('metric');
        bindOne('vo-mode-cooper', 'click', function () { setMode('cooper'); });
        bindOne('vo-mode-rockport', 'click', function () { setMode('rockport'); });
        bindOne('vo-mode-rhr', 'click', function () { setMode('rhr'); });
        bindOne('vo-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('vo-unit-metric', 'click', function () { setUnits('metric'); });
        document.querySelectorAll('.vo-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.voGender;
            updateGenderDisplay();
            recompute();
          });
        });
        ['vo-age', 'vo-cooper-dist', 'vo-weight', 'vo-walk-min', 'vo-walk-sec', 'vo-walk-hr', 'vo-rhr', 'vo-hrmax', 'vo-rest-hr'].forEach(function (id) {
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
        console.error('[vo2-max] init failed:', err);
      }
    }

    init();
  })();
  </script>
