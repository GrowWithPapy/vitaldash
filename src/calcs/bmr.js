  <script>
  const AMAZON_TAG_BMR = 'growwithpas0e-20';
  function buildAmazonUrlBMR(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_BMR;
  }
  const BMR_AFFILIATES = [
    {
      title: 'Withings Body Smart Scale',
      desc: 'BMR starts with an honest bodyweight. A consistent morning weigh-in beats a guess.',
      query: 'Withings Body Smart Scale',
      image: '/assets/aff/smart-scale.svg',
    },
    {
      title: 'Accu-Measure Body Fat Caliper',
      desc: 'Katch-McArdle needs body fat. Calipers used the same way each time are enough for a comparison.',
      query: 'Accu-Measure Body Fat Caliper',
      image: '/assets/aff/calipers.svg',
    },
    {
      title: 'MyoTape Body Tape Measure',
      desc: 'Pair a Navy body-fat estimate with this BMR page if you do not own calipers.',
      query: 'MyoTape Body Tape Measure',
      image: '/assets/aff/measuring-tape.svg',
    },
    {
      title: 'Escali Primo Digital Food Scale',
      desc: 'Once BMR becomes a TDEE target, weighed portions tell you if the estimate was close.',
      query: 'Escali Primo Digital Food Scale',
      image: '/assets/aff/food-scale.svg',
    },
  ];

  (function () {
    const state = {
      units: 'imperial',
      gender: 'male',
      age: 30,
      weightKg: 70,
      heightCm: 175,
      bodyFat: 0,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[bmr] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.age = parseFloat($('bmr-age').value) || 0;
      const w = parseFloat($('bmr-weight').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      if (state.units === 'metric') {
        state.heightCm = parseFloat($('bmr-height-cm').value) || 0;
      } else {
        const ft = parseFloat($('bmr-height-ft').value) || 0;
        const inch = parseFloat($('bmr-height-in').value) || 0;
        state.heightCm = ftInToCm(ft, inch);
      }
      state.bodyFat = parseFloat($('bmr-bf').value) || 0;
    }

    function updateUnitDisplay() {
      $('bmr-weight-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('bmr-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('bmr-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('bmr-height-metric-row').classList.toggle('hidden', state.units !== 'metric');
      $('bmr-height-imperial-row').classList.toggle('hidden', state.units === 'metric');
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.bmr-gender-btn').forEach(function (b) {
        const active = b.dataset.bmrGender === state.gender;
        b.className = 'bmr-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function fmt(n) { return Math.round(n).toLocaleString(); }

    function compute() {
      const valid = state.weightKg > 0 && state.heightCm > 0 && state.age > 0;
      if (!valid) {
        $('bmr-value').textContent = '--';
        $('bmr-tdee-preview').textContent = 'Moderate TDEE: -- kcal/day';
        $('bmr-katch-row').classList.add('hidden');
        return;
      }
      const bmr = calcBMR(state.weightKg, state.heightCm, state.age, state.gender);
      $('bmr-value').textContent = fmt(bmr);
      $('bmr-tdee-preview').textContent = 'Moderate TDEE: ' + fmt(calcTDEE(bmr, 1.55)) + ' kcal/day';

      const katch = calcBMRKatchMcArdle(state.weightKg, state.bodyFat);
      if (katch) {
        $('bmr-katch-row').classList.remove('hidden');
        $('bmr-katch').textContent = fmt(katch) + ' kcal/day';
        const delta = Math.round(katch - bmr);
        const sign = delta > 0 ? '+' : '';
        $('bmr-katch-delta').textContent = sign + delta + ' kcal vs Mifflin-St Jeor';
      } else {
        $('bmr-katch-row').classList.add('hidden');
      }
    }

    function renderAffiliates() {
      renderCompactAffiliates('bmr-affiliate-row', BMR_AFFILIATES, buildAmazonUrlBMR);
    }

    function recompute() {
      readInputs();
      compute();
    }

    function setUnits(units) {
      if (units === state.units) return;
      const weightEl = $('bmr-weight');
      const w = parseFloat(weightEl.value);
      if (!isNaN(w) && w > 0) {
        weightEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      if (units === 'metric') {
        const ft = parseFloat($('bmr-height-ft').value) || 0;
        const inch = parseFloat($('bmr-height-in').value) || 0;
        $('bmr-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('bmr-height-cm').value) || 0;
        const converted = cmToFtIn(cm);
        $('bmr-height-ft').value = converted.ft;
        $('bmr-height-in').value = converted.in;
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_bmr_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_bmr_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        updateGenderDisplay();

        bindOne('bmr-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('bmr-unit-metric', 'click', function () { setUnits('metric'); });
        ['bmr-age', 'bmr-weight', 'bmr-height-cm', 'bmr-height-ft', 'bmr-height-in', 'bmr-bf'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.bmr-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.bmrGender;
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
        console.error('[bmr] init failed:', err);
      }
    }

    init();
  })();
  </script>
