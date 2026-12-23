  <script>
  const AMAZON_TAG_BMR = 'growwithpas0e-20';
  function buildAmazonUrlBMR(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_BMR;
  }
  const BMR_AFFILIATES = [
    {
      title: 'Smart bathroom scale',
      desc: 'BMR starts with an honest bodyweight. A consistent morning weigh-in beats a guess.',
      query: 'smart bathroom scale bluetooth',
      image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=300&q=80',
    },
    {
      title: 'Body fat calipers',
      desc: 'Katch-McArdle needs body fat. Calipers used the same way each time are enough for a comparison.',
      query: 'body fat calipers skinfold accumeasure',
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=300&q=80',
    },
    {
      title: 'Flexible measuring tape',
      desc: 'Pair a Navy body-fat estimate with this BMR page if you do not own calipers.',
      query: 'myotape body measuring tape self retracting',
      image: 'https://images.unsplash.com/photo-1590650153855-d9e808231d41?w=300&q=80',
    },
    {
      title: 'Digital food scale',
      desc: 'Once BMR becomes a TDEE target, weighed portions tell you if the estimate was close.',
      query: 'digital kitchen food scale grams ounces',
      image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=300&q=80',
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
      const row = $('bmr-affiliate-row');
      if (!row) return;
      row.innerHTML = BMR_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlBMR(item.query);
        return '<a href="' + url + '" target="_blank" rel="sponsored noopener" class="group block bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-sm hover:border-brand-400 transition-colors">' +
          '<div class="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">' +
            '<img src="' + item.image + '" alt="' + item.title + '" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />' +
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
