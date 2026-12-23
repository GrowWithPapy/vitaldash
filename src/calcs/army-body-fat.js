  <script>
  const AMAZON_TAG_ABF = 'growwithpas0e-20';
  function buildAmazonUrlABF(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_ABF;
  }
  const ARMY_BF_AFFILIATES = [
    {
      title: 'MyoTape Body Tape Measure',
      desc: 'Self-retracting tape with mm markings. Tape tests fail when the tape stretches.',
      query: 'MyoTape Body Tape Measure',
      image: '/assets/aff/measuring-tape.svg',
    },
    {
      title: 'Accu-Measure Body Fat Caliper',
      desc: 'A second method when you want a check beyond circumference.',
      query: 'Accu-Measure Body Fat Caliper',
      image: '/assets/aff/calipers.svg',
    },
    {
      title: 'Withings Body Smart Scale',
      desc: 'Trend body composition between tape checks. Use the same scale each time.',
      query: 'Withings Body Smart Scale',
      image: '/assets/aff/smart-scale.svg',
    },
    {
      title: 'Whey protein isolate',
      desc: 'Useful when the goal is holding lean mass while body fat comes down.',
      query: 'whey protein isolate',
      image: '/assets/aff/whey-protein.svg',
    },
  ];

  (function () {
    const state = {
      units: 'imperial',
      method: 'army-2023',
      gender: 'male',
      age: 25,
      weightLb: 180,
      heightIn: 70,
      neckIn: 15.5,
      waistIn: 34,
      hipIn: 38,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[army-body-fat] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function needsHeight() {
      return state.method !== 'army-2023';
    }

    function needsNeck() {
      return state.method !== 'army-2023';
    }

    function needsHip() {
      return state.gender === 'female' && state.method !== 'army-2023';
    }

    function updateUnitDisplay() {
      const len = state.units === 'metric' ? '(cm)' : '(in)';
      const wt = state.units === 'metric' ? '(kg)' : '(lb)';
      $('abf-weight-unit').textContent = wt;
      $('abf-height-unit').textContent = len;
      $('abf-neck-unit').textContent = len;
      $('abf-waist-unit').textContent = len;
      $('abf-hip-unit').textContent = len;
      $('abf-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('abf-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
    }

    function updateMethodDisplay() {
      document.querySelectorAll('.abf-method-btn').forEach(function (b) {
        const active = b.dataset.abfMethod === state.method;
        b.className = 'abf-method-btn px-2 py-2 rounded-md transition-all text-left ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
      $('abf-height-row').classList.toggle('hidden', !needsHeight());
      $('abf-neck-row').classList.toggle('hidden', !needsNeck());
      $('abf-hip-row').classList.toggle('hidden', !needsHip());
      if (state.method === 'army-2023') {
        $('abf-method-help').textContent = '2023+ Army method: abdomen at the navel plus body weight.';
        $('abf-waist-label').textContent = 'Abdomen at navel';
        $('abf-waist-help').textContent = 'Army: at the navel, tape level, relaxed exhale.';
      } else if (state.method === 'army-legacy') {
        $('abf-method-help').textContent = 'Legacy Army multi-site: neck and abdomen for men; neck, waist at navel, and hip for women.';
        $('abf-waist-label').textContent = state.gender === 'female' ? 'Waist at navel' : 'Abdomen at navel';
        $('abf-waist-help').textContent = 'Legacy Army women: waist at the navel, not the narrowest point.';
      } else {
        $('abf-method-help').textContent = 'US Navy: height, neck, waist, and hip for women.';
        $('abf-waist-label').textContent = 'Waist';
        $('abf-waist-help').textContent = state.gender === 'male' ? 'Navy men: at the navel.' : 'Navy women: at the narrowest point of the torso.';
      }
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.abf-gender-btn').forEach(function (b) {
        const active = b.dataset.abfGender === state.gender;
        b.className = 'abf-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
      updateMethodDisplay();
    }

    function readInputs() {
      const toIn = state.units === 'metric' ? cmToIn : function (n) { return n; };
      state.age = parseFloat($('abf-age').value) || 0;
      const w = parseFloat($('abf-weight').value) || 0;
      state.weightLb = state.units === 'metric' ? kgToLb(w) : w;
      state.heightIn = toIn(parseFloat($('abf-height').value) || 0);
      state.neckIn = toIn(parseFloat($('abf-neck').value) || 0);
      state.waistIn = toIn(parseFloat($('abf-waist').value) || 0);
      state.hipIn = toIn(parseFloat($('abf-hip').value) || 0);
    }

    function estimateBodyFat() {
      if (state.method === 'army-2023') {
        return armyOneSiteBodyFat(state.weightLb, state.waistIn, state.gender);
      }
      if (state.gender === 'male') {
        if (state.method === 'army-legacy') return armyLegacyBodyFatMale(state.waistIn, state.neckIn, state.heightIn);
        return navyBodyFatMale(state.waistIn, state.neckIn, state.heightIn);
      }
      if (state.method === 'army-legacy') return armyLegacyBodyFatFemale(state.waistIn, state.hipIn, state.neckIn, state.heightIn);
      return navyBodyFatFemale(state.waistIn, state.hipIn, state.neckIn, state.heightIn);
    }

    function massLabel(lb) {
      if (state.units === 'metric') return (lb / 2.20462).toFixed(1) + ' kg';
      return lb.toFixed(1) + ' lb';
    }

    function clearResults() {
      $('abf-result').textContent = '--';
      $('abf-category').textContent = 'Enter measurements';
      $('abf-rounded').textContent = 'Army standards use the nearest whole percent.';
      $('abf-fat').textContent = '--';
      $('abf-lean').textContent = '--';
      $('abf-standard').textContent = '--';
      $('abf-pass').textContent = '--';
    }

    function compute() {
      const bf = estimateBodyFat();
      if (bf == null || isNaN(bf) || bf < 0 || bf > 70 || state.weightLb <= 0) {
        clearResults();
        return;
      }
      const rounded = Math.round(bf);
      $('abf-result').textContent = bf.toFixed(1);
      $('abf-category').textContent = bodyFatCategory(bf, state.gender);
      $('abf-rounded').textContent = 'Rounded for Army standards: ' + rounded + '%';
      const fatLb = state.weightLb * (bf / 100);
      $('abf-fat').textContent = massLabel(fatLb);
      $('abf-lean').textContent = massLabel(state.weightLb - fatLb);
      const check = armyCompliance(rounded, state.age, state.gender);
      if (!check) {
        $('abf-standard').textContent = 'Enter age 17 or older';
        $('abf-pass').textContent = '--';
        return;
      }
      $('abf-standard').textContent = check.band + ' max ' + check.max + '%';
      $('abf-pass').textContent = check.pass ? 'Pass' : 'Fail';
    }

    function recompute() {
      readInputs();
      compute();
    }

    function renderAffiliates() {
      renderCompactAffiliates('abf-affiliate-row', ARMY_BF_AFFILIATES, buildAmazonUrlABF);
    }

    function setUnits(units) {
      if (units === state.units) return;
      ['abf-height', 'abf-neck', 'abf-waist', 'abf-hip'].forEach(function (id) {
        const el = $(id);
        const v = parseFloat(el.value);
        if (!isNaN(v) && v > 0) el.value = units === 'metric' ? inToCm(v).toFixed(1) : cmToIn(v).toFixed(1);
      });
      const wEl = $('abf-weight');
      const w = parseFloat(wEl.value);
      if (!isNaN(w) && w > 0) wEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_abf_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        let savedGender = 'male';
        let savedMethod = 'army-2023';
        try {
          savedUnits = localStorage.getItem('vd_abf_units') || 'imperial';
          savedGender = localStorage.getItem('vd_abf_gender') || 'male';
          savedMethod = localStorage.getItem('vd_abf_method') || 'army-2023';
        } catch (e) {}
        state.units = savedUnits;
        state.gender = savedGender;
        state.method = savedMethod;
        updateUnitDisplay();
        updateGenderDisplay();

        bindOne('abf-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('abf-unit-metric', 'click', function () { setUnits('metric'); });
        document.querySelectorAll('.abf-method-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.method = b.dataset.abfMethod;
            updateMethodDisplay();
            recompute();
            try { localStorage.setItem('vd_abf_method', state.method); } catch (e) {}
          });
        });
        document.querySelectorAll('.abf-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.abfGender;
            updateGenderDisplay();
            recompute();
            try { localStorage.setItem('vd_abf_gender', state.gender); } catch (e) {}
          });
        });
        ['abf-age', 'abf-weight', 'abf-height', 'abf-neck', 'abf-waist', 'abf-hip'].forEach(function (id) {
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
        console.error('[army-body-fat] init failed:', err);
      }
    }

    init();
  })();
  </script>
