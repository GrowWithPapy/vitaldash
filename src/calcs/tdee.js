  <script>
  const AMAZON_TAG_TDEE = 'growwithpas0e-20';
  function buildAmazonUrlTDEE(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_TDEE;
  }
  const TDEE_AFFILIATES = [
    {
      title: 'Escali Primo Digital Food Scale',
      desc: 'A 14-day TDEE check only works if intake is weighed, not guessed.',
      query: 'Escali Primo Digital Food Scale',
      image: '/assets/aff/food-scale.svg',
    },
    {
      title: 'Fitbit Charge 6',
      desc: 'Steps and training load explain why two people with the same BMR have different TDEEs.',
      query: 'Fitbit Charge 6 fitness tracker',
      image: '/assets/aff/fitness-tracker.svg',
    },
    {
      title: 'Withings Body Smart Scale',
      desc: 'Daily weigh-ins make the weekly average that confirms or corrects your TDEE.',
      query: 'Withings Body Smart Scale',
      image: '/assets/aff/smart-scale.svg',
    },
    {
      title: 'Meal prep containers',
      desc: 'Pre-portion meals so the calorie target from this page survives a busy week.',
      query: 'Prep Naturals glass meal prep containers',
      image: '/assets/aff/meal-prep.svg',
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
      bodyFat: 0,
      tdee: 0,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[tdee] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.age = parseFloat($('tdee-age').value) || 0;
      const w = parseFloat($('tdee-weight').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      if (state.units === 'metric') {
        state.heightCm = parseFloat($('tdee-height-cm').value) || 0;
      } else {
        const ft = parseFloat($('tdee-height-ft').value) || 0;
        const inch = parseFloat($('tdee-height-in').value) || 0;
        state.heightCm = ftInToCm(ft, inch);
      }
      state.activity = $('tdee-activity').value || 'moderate';
      state.bodyFat = parseFloat($('tdee-bf').value) || 0;
    }

    function updateUnitDisplay() {
      $('tdee-weight-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('tdee-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('tdee-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('tdee-height-metric-row').classList.toggle('hidden', state.units !== 'metric');
      $('tdee-height-imperial-row').classList.toggle('hidden', state.units === 'metric');
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.tdee-gender-btn').forEach(function (b) {
        const active = b.dataset.tdeeGender === state.gender;
        b.className = 'tdee-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function fmt(n) { return Math.round(n).toLocaleString(); }

    function currentGoal() {
      return window.VitalDashPlan ? VitalDashPlan.getGoalMode() : 'maintain';
    }

    function publishPlan(plan) {
      if (window.VitalDashPlan) VitalDashPlan.update(plan);
    }

    function compute() {
      const valid = state.weightKg > 0 && state.heightCm > 0 && state.age > 0;
      const cta = $('tdee-deficit-cta');
      const mode = currentGoal();
      if (!valid) {
        $('tdee-value').textContent = '--';
        $('tdee-bmr').textContent = '-- kcal';
        $('tdee-cut').textContent = '--';
        $('tdee-maintain').textContent = '--';
        $('tdee-bulk').textContent = '--';
        $('tdee-katch-row').classList.add('hidden');
        if (cta) cta.href = '/calorie-deficit-calculator';
        state.tdee = 0;
        publishPlan({ ready: false, goalMode: mode, title: 'TDEE Calculator', path: '/tdee-calculator' });
        return;
      }

      const bmr = calcBMR(state.weightKg, state.heightCm, state.age, state.gender);
      const mult = activityMultiplier(state.activity);
      const tdee = calcTDEE(bmr, mult);
      const goals = calorieGoalTargets(tdee);
      const target = calorieTargetForGoal(tdee, mode);
      state.tdee = Math.round(tdee);

      const kicker = $('tdee-goal-kicker');
      if (kicker) {
        kicker.textContent = mode === 'cut' ? 'Cutting target' : (mode === 'bulk' ? 'Lean bulk target' : 'Your TDEE');
      }
      $('tdee-value').textContent = fmt(target);
      $('tdee-bmr').textContent = fmt(bmr) + ' kcal';
      $('tdee-mult').textContent = 'x ' + mult;
      $('tdee-cut').textContent = fmt(goals.cut);
      $('tdee-maintain').textContent = fmt(goals.maintain);
      $('tdee-bulk').textContent = fmt(goals.bulk);
      $('tdee-formula-note').textContent = mode === 'maintain'
        ? 'Mifflin-St Jeor BMR times activity.'
        : (mode === 'cut' ? 'TDEE minus 500 kcal, about 1 lb per week.' : 'Lean bulk: TDEE plus 300 kcal.');

      const katchBmr = calcBMRKatchMcArdle(state.weightKg, state.bodyFat);
      if (katchBmr) {
        const katchTdee = calcTDEE(katchBmr, mult);
        $('tdee-katch-row').classList.remove('hidden');
        $('tdee-katch').textContent = fmt(katchBmr) + ' BMR · ' + fmt(katchTdee) + ' TDEE';
      } else {
        $('tdee-katch-row').classList.add('hidden');
      }

      if (cta) cta.href = '/calorie-deficit-calculator?tdee=' + state.tdee;

      const macros = window.VitalDashPlan ? VitalDashPlan.macrosFor(target, state.weightKg, mode) : null;
      publishPlan({
        ready: true,
        goalMode: mode,
        title: 'TDEE Calculator',
        path: '/tdee-calculator',
        calories: target,
        protein: macros ? macros.protein.g : null,
        carbs: macros ? macros.carbs.g : null,
        fat: macros ? macros.fat.g : null,
        pace: mode === 'cut' ? 'About 1 lb / 0.45 kg per week' : (mode === 'bulk' ? 'Lean surplus of 300 kcal' : 'Hold weight at TDEE'),
      });
    }

    function renderAffiliates() {
      const row = $('tdee-affiliate-row');
      if (!row) return;
      row.innerHTML = TDEE_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlTDEE(item.query);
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
      const weightEl = $('tdee-weight');
      const w = parseFloat(weightEl.value);
      if (!isNaN(w) && w > 0) {
        weightEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      if (units === 'metric') {
        const ft = parseFloat($('tdee-height-ft').value) || 0;
        const inch = parseFloat($('tdee-height-in').value) || 0;
        $('tdee-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('tdee-height-cm').value) || 0;
        const converted = cmToFtIn(cm);
        $('tdee-height-ft').value = converted.ft;
        $('tdee-height-in').value = converted.in;
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_tdee_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_tdee_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        updateGenderDisplay();

        bindOne('tdee-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('tdee-unit-metric', 'click', function () { setUnits('metric'); });
        ['tdee-age', 'tdee-weight', 'tdee-height-cm', 'tdee-height-ft', 'tdee-height-in', 'tdee-bf', 'tdee-activity'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.tdee-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.tdeeGender;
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

        if (window.VitalDashPlan) {
          VitalDashPlan.bind({
            calculator: 'tdee',
            title: 'TDEE Calculator',
            defaultGoal: 'maintain',
            onGoalChange: function () { recompute(); },
          });
        }

        recompute();
        renderAffiliates();
      } catch (err) {
        console.error('[tdee] init failed:', err);
      }
    }

    init();
  })();
  </script>
