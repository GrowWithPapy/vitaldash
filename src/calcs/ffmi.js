  <script>
  const AMAZON_TAG_FF = 'growwithpas0e-20';
  function buildAmazonUrlFF(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_FF;
  }
  const FFMI_AFFILIATES = [
    {
      title: 'Digital body fat caliper',
      desc: 'A tighter body-fat input than a guess, if you use the same sites each time.',
      query: 'digital body fat caliper',
      image: '/assets/aff/calipers.svg',
    },
    {
      title: 'Smart body composition scale',
      desc: 'Daily trend readings. Less precise than calipers, useful for weekly averages.',
      query: 'smart body composition scale',
      image: '/assets/aff/smart-scale.svg',
    },
    {
      title: 'Whey protein isolate',
      desc: 'An easy way to close a daily protein gap while building or holding lean mass.',
      query: 'whey protein isolate',
      image: '/assets/aff/whey-protein.svg',
    },
    {
      title: 'Creatine monohydrate',
      desc: 'The most studied strength supplement for training volume and lean mass.',
      query: 'creatine monohydrate',
      image: '/assets/aff/creatine.svg',
    },
  ];

  (function () {
    const state = {
      units: 'imperial',
      gender: 'male',
      weightKg: 0,
      heightCm: 0,
      bodyFat: 0,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[ffmi] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function updateUnitDisplay() {
      const metric = state.units === 'metric';
      $('ff-weight-unit').textContent = metric ? 'kg' : 'lb';
      $('ff-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (!metric ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('ff-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (metric ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('ff-height-metric-row').classList.toggle('hidden', !metric);
      $('ff-height-imperial-row').classList.toggle('hidden', metric);
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.ff-gender-btn').forEach(function (b) {
        const active = b.dataset.ffGender === state.gender;
        b.className = 'ff-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function readInputs() {
      const w = parseFloat($('ff-weight').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      if (state.units === 'metric') {
        state.heightCm = parseFloat($('ff-height-cm').value) || 0;
      } else {
        const ft = parseFloat($('ff-height-ft').value) || 0;
        const inch = parseFloat($('ff-height-in').value) || 0;
        state.heightCm = ftInToCm(ft, inch);
      }
      state.bodyFat = parseFloat($('ff-bf').value);
    }

    function massLabel(kg) {
      if (state.units === 'imperial') return kgToLb(kg).toFixed(1) + ' lb';
      return kg.toFixed(1) + ' kg';
    }

    function placeMarker(norm) {
      const marker = $('ff-marker');
      const min = state.gender === 'female' ? 12 : 16;
      const max = state.gender === 'female' ? 23 : 27;
      const pct = Math.max(0, Math.min(100, ((norm - min) / (max - min)) * 100));
      marker.style.left = 'calc(' + pct + '% - 6px)';
      marker.classList.remove('hidden');
    }

    function resetOutputs() {
      $('ff-norm').textContent = '--';
      $('ff-category').textContent = 'Enter weight, height, and body fat';
      $('ff-lean').textContent = '--';
      $('ff-fat').textContent = '--';
      $('ff-raw').textContent = '--';
      $('ff-adj').textContent = '--';
      $('ff-marker').classList.add('hidden');
    }

    function compute() {
      const masses = leanAndFatMass(state.weightKg, state.bodyFat);
      const raw = masses ? calcFFMI(masses.leanKg, state.heightCm) : null;
      const norm = raw != null ? normalizedFFMI(raw, state.heightCm) : null;
      if (!masses || raw == null || norm == null) {
        resetOutputs();
        return;
      }
      const cat = ffmiCategory(norm, state.gender);
      $('ff-norm').textContent = norm.toFixed(1);
      $('ff-category').textContent = cat ? cat.label : '--';
      $('ff-lean').textContent = massLabel(masses.leanKg);
      $('ff-fat').textContent = massLabel(masses.fatKg);
      $('ff-raw').textContent = raw.toFixed(1);
      $('ff-adj').textContent = (norm - raw >= 0 ? '+' : '') + (norm - raw).toFixed(2);
      $('ff-note').textContent = cat ? cat.note : 'Normalized to 1.80 m height.';
      placeMarker(norm);
    }

    function recompute() {
      readInputs();
      compute();
    }

    function renderAffiliates() {
      renderCompactAffiliates('ff-affiliate-row', FFMI_AFFILIATES, buildAmazonUrlFF);
    }

    function setUnits(units) {
      if (units === state.units) return;
      const weightEl = $('ff-weight');
      const w = parseFloat(weightEl.value);
      if (!isNaN(w) && w > 0) {
        weightEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      if (units === 'metric') {
        const ft = parseFloat($('ff-height-ft').value) || 0;
        const inch = parseFloat($('ff-height-in').value) || 0;
        $('ff-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('ff-height-cm').value) || 0;
        const converted = cmToFtIn(cm);
        $('ff-height-ft').value = converted.ft;
        $('ff-height-in').value = converted.in;
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_ff_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        let savedGender = 'male';
        try {
          savedUnits = localStorage.getItem('vd_ff_units') || 'imperial';
          savedGender = localStorage.getItem('vd_ff_gender') || 'male';
        } catch (e) {}
        state.units = 'imperial';
        state.gender = savedGender;
        updateUnitDisplay();
        updateGenderDisplay();
        if (savedUnits === 'metric') setUnits('metric');
        bindOne('ff-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('ff-unit-metric', 'click', function () { setUnits('metric'); });
        document.querySelectorAll('.ff-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.ffGender;
            updateGenderDisplay();
            recompute();
            try { localStorage.setItem('vd_ff_gender', state.gender); } catch (e) {}
          });
        });
        ['ff-weight', 'ff-height-cm', 'ff-height-ft', 'ff-height-in', 'ff-bf'].forEach(function (id) {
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
        console.error('[ffmi] init failed:', err);
      }
    }

    init();
  })();
  </script>
