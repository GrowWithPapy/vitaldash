  <script>
  const AMAZON_TAG_MC = 'growwithpas0e-20';
  function buildAmazonUrlMC(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_MC;
  }
  const MAINTENANCE_AFFILIATES = [
    {
      title: 'Digital food scale',
      desc: 'A 14-day maintenance test fails if portions are guessed. Weigh the food.',
      query: 'digital kitchen food scale grams ounces',
      image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=300&q=80',
    },
    {
      title: 'Smart bathroom scale',
      desc: 'Judge maintenance on a 7-day average. Daily weigh-ins make that average honest.',
      query: 'smart bathroom scale bluetooth',
      image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=300&q=80',
    },
    {
      title: 'Meal prep containers',
      desc: 'Hold the same intake on busy days so the weekly average does not drift.',
      query: 'meal prep containers bento glass',
      image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=300&q=80',
    },
    {
      title: 'Whey protein powder',
      desc: 'Keep protein high while calories sit at maintenance after a cut.',
      query: 'whey protein powder unflavored',
      image: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=300&q=80',
    },
  ];

  (function () {
    const state = {
      units: 'imperial',
      gender: 'male',
      age: 30,
      weightKg: 70,
      heightCm: 175,
      activity: 'moderate',
      tdeeOverride: 0,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[maintenance-calorie] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.age = parseFloat($('mc-age').value) || 0;
      const w = parseFloat($('mc-weight').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      if (state.units === 'metric') {
        state.heightCm = parseFloat($('mc-height-cm').value) || 0;
      } else {
        const ft = parseFloat($('mc-height-ft').value) || 0;
        const inch = parseFloat($('mc-height-in').value) || 0;
        state.heightCm = ftInToCm(ft, inch);
      }
      state.activity = $('mc-activity').value || 'moderate';
      state.tdeeOverride = parseFloat($('mc-tdee').value) || 0;
    }

    function updateUnitDisplay() {
      $('mc-weight-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('mc-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('mc-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('mc-height-metric-row').classList.toggle('hidden', state.units !== 'metric');
      $('mc-height-imperial-row').classList.toggle('hidden', state.units === 'metric');
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.mc-gender-btn').forEach(function (b) {
        const active = b.dataset.mcGender === state.gender;
        b.className = 'mc-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function fmt(n) { return Math.round(n).toLocaleString(); }

    function compute() {
      let bmr = 0;
      let tdee = 0;
      if (state.tdeeOverride >= 1000) {
        tdee = state.tdeeOverride;
        $('mc-source-note').textContent = 'Using the TDEE you entered.';
        $('mc-bmr').textContent = 'Override, BMR not used';
      } else if (state.weightKg > 0 && state.heightCm > 0 && state.age > 0) {
        bmr = calcBMR(state.weightKg, state.heightCm, state.age, state.gender);
        tdee = calcTDEE(bmr, activityMultiplier(state.activity));
        $('mc-source-note').textContent = 'Equals estimated TDEE from Mifflin-St Jeor.';
        $('mc-bmr').textContent = fmt(bmr) + ' kcal/day';
      }

      const range = maintenanceCalorieRange(tdee);
      if (!range) {
        $('mc-value').textContent = '--';
        $('mc-low').textContent = '-- kcal';
        $('mc-high').textContent = '-- kcal';
        return;
      }
      $('mc-value').textContent = fmt(range.target);
      $('mc-low').textContent = fmt(range.low) + ' kcal';
      $('mc-high').textContent = fmt(range.high) + ' kcal';
      const cta = $('mc-deficit-cta');
      if (cta) cta.href = '/calorie-deficit-calculator?tdee=' + range.target;
    }

    function renderAffiliates() {
      const row = $('mc-affiliate-row');
      if (!row) return;
      row.innerHTML = MAINTENANCE_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlMC(item.query);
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
      const weightEl = $('mc-weight');
      const w = parseFloat(weightEl.value);
      if (!isNaN(w) && w > 0) {
        weightEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      if (units === 'metric') {
        const ft = parseFloat($('mc-height-ft').value) || 0;
        const inch = parseFloat($('mc-height-in').value) || 0;
        $('mc-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('mc-height-cm').value) || 0;
        const converted = cmToFtIn(cm);
        $('mc-height-ft').value = converted.ft;
        $('mc-height-in').value = converted.in;
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_mc_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_mc_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        updateGenderDisplay();

        bindOne('mc-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('mc-unit-metric', 'click', function () { setUnits('metric'); });
        ['mc-age', 'mc-weight', 'mc-height-cm', 'mc-height-ft', 'mc-height-in', 'mc-activity', 'mc-tdee'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.mc-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.mcGender;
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
        console.error('[maintenance-calorie] init failed:', err);
      }
    }

    init();
  })();
  </script>
