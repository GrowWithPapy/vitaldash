  <script>
  const AMAZON_TAG_CB = 'growwithpas0e-20';
  function buildAmazonUrlCB(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_CB;
  }
  const CB_AFFILIATES = [
    {
      title: 'Fitbit Charge 6',
      desc: 'Automatic step counts beat guessing whether you actually hit 8,000.',
      query: 'Fitbit Charge 6 fitness tracker',
      image: '/assets/aff/fitness-tracker.svg',
    },
    {
      title: 'Insulated water bottle',
      desc: 'Keep water close on walks so the session does not stall from thirst.',
      query: 'insulated water bottle 32 oz',
      image: '/assets/aff/water-bottle.svg',
    },
    {
      title: 'Electrolyte packets',
      desc: 'Useful on long walks, hot days, or sweaty HIIT sessions.',
      query: 'electrolyte drink mix packets',
      image: '/assets/aff/electrolytes.svg',
    },
    {
      title: 'Withings Body Smart Scale',
      desc: 'See whether extra walking actually moves the weekly weight average.',
      query: 'Withings Body Smart Scale',
      image: '/assets/aff/smart-scale.svg',
    },
  ];

  (function () {
    const state = {
      mode: 'activity',
      units: 'imperial',
      gender: 'male',
      activity: 'walk-brisk',
      minutes: 30,
      steps: 8000,
      weightKg: 70,
      heightCm: 175,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[calories-burned] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      const w = parseFloat($('cb-weight').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      state.activity = $('cb-activity').value || 'walk-brisk';
      state.minutes = parseFloat($('cb-minutes').value) || 0;
      state.steps = parseFloat($('cb-steps').value) || 0;
      if (state.units === 'metric') {
        state.heightCm = parseFloat($('cb-height-cm').value) || 0;
      } else {
        const ft = parseFloat($('cb-height-ft').value) || 0;
        const inch = parseFloat($('cb-height-in').value) || 0;
        state.heightCm = ftInToCm(ft, inch);
      }
    }

    function updateUnitDisplay() {
      $('cb-weight-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('cb-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('cb-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('cb-height-metric-row').classList.toggle('hidden', state.units !== 'metric');
      $('cb-height-imperial-row').classList.toggle('hidden', state.units === 'metric');
    }

    function updateModeDisplay() {
      const activity = state.mode === 'activity';
      $('cb-mode-activity').className = 'px-3 py-1.5 rounded-md transition-all ' + (activity ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('cb-mode-steps').className = 'px-3 py-1.5 rounded-md transition-all ' + (!activity ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('cb-activity-fields').classList.toggle('hidden', !activity);
      $('cb-steps-fields').classList.toggle('hidden', activity);
      $('cb-activity-stats').classList.toggle('hidden', !activity);
      $('cb-steps-stats').classList.toggle('hidden', activity);
      $('cb-primary-label').textContent = activity ? 'Calories burned' : 'Calories from steps';
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.cb-gender-btn').forEach(function (b) {
        const active = b.dataset.cbGender === state.gender;
        b.className = 'cb-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function fmt(n) { return Math.round(n).toLocaleString(); }

    function resetOutputs() {
      $('cb-value').textContent = '--';
      $('cb-per-min').textContent = '--';
      $('cb-deficit-pct').textContent = '--';
      $('cb-miles').textContent = '--';
      $('cb-km').textContent = '--';
      $('cb-time').textContent = '--';
      $('cb-stride').textContent = '--';
    }

    function compute() {
      if (state.mode === 'activity') {
        const meta = ACTIVITY_METS[state.activity];
        const burned = meta ? caloriesFromMet(meta.met, state.weightKg, state.minutes) : null;
        if (!burned) {
          resetOutputs();
          return;
        }
        $('cb-value').textContent = fmt(burned.kcal);
        $('cb-per-min').textContent = burned.kcalPerMin.toFixed(1);
        $('cb-deficit-pct').textContent = ((burned.kcal / 500) * 100).toFixed(0) + '%';
        $('cb-note').textContent = meta.label + ' at ' + meta.met.toFixed(1) + ' METs.';
        return;
      }

      const result = caloriesFromSteps(state.steps, state.heightCm, state.weightKg, state.gender);
      if (!result) {
        resetOutputs();
        return;
      }
      $('cb-value').textContent = fmt(result.kcal);
      $('cb-miles').textContent = result.distance.miles.toFixed(2);
      $('cb-km').textContent = result.distance.km.toFixed(2);
      $('cb-time').textContent = Math.round(result.minutes) + ' min';
      $('cb-stride').textContent = state.units === 'imperial'
        ? (result.distance.strideM * 39.3701).toFixed(1) + ' in'
        : (result.distance.strideM * 100).toFixed(0) + ' cm';
      $('cb-note').textContent = 'Walking estimate at ' + result.met.toFixed(1) + ' METs and 100 steps/min.';
    }

    function renderAffiliates() {
      const row = $('cb-affiliate-row');
      if (!row) return;
      row.innerHTML = CB_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlCB(item.query);
        return '<a href="' + url + '" target="_blank" rel="sponsored noopener" data-product="' + item.title + '" class="group block bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-sm hover:border-brand-400 transition-colors">' +
          '<div class="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">' +
            '<img src="' + item.image + '" alt="' + item.title + '" width="400" height="300" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />' +
          '</div>' +
          '<div class="p-3">' +
            '<p class="text-sm font-semibold leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-400">' + item.title + '</p>' +
            '<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">' + item.desc + '</p>' +
            '<p class="text-[10px] text-slate-400 mt-1.5 inline-flex items-center gap-1">View on Amazon' +
              '<svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M7 7h10v10"/></svg>' +
            '</p>' +
          '</div>' +
        '</a>';
      }).join('');
    }

    function recompute() {
      readInputs();
      compute();
    }

    function setUnits(units) {
      if (units === state.units) return;
      const weightEl = $('cb-weight');
      const w = parseFloat(weightEl.value);
      if (!isNaN(w) && w > 0) {
        weightEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      if (units === 'metric') {
        const ft = parseFloat($('cb-height-ft').value) || 0;
        const inch = parseFloat($('cb-height-in').value) || 0;
        $('cb-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('cb-height-cm').value) || 0;
        const converted = cmToFtIn(cm);
        $('cb-height-ft').value = converted.ft;
        $('cb-height-in').value = converted.in;
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_cb_units', units); } catch (e) {}
    }

    function setMode(mode) {
      state.mode = mode;
      updateModeDisplay();
      recompute();
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_cb_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        updateModeDisplay();
        updateGenderDisplay();

        bindOne('cb-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('cb-unit-metric', 'click', function () { setUnits('metric'); });
        bindOne('cb-mode-activity', 'click', function () { setMode('activity'); });
        bindOne('cb-mode-steps', 'click', function () { setMode('steps'); });
        ['cb-weight', 'cb-activity', 'cb-minutes', 'cb-steps', 'cb-height-cm', 'cb-height-ft', 'cb-height-in'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.cb-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.cbGender;
            updateGenderDisplay();
            recompute();
          });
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
        console.error('[calories-burned] init failed:', err);
      }
    }

    init();
  })();
  </script>
