  <script>
  const AMAZON_TAG_CARB = 'growwithpas0e-20';
  function buildAmazonUrlCarb(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_CARB;
  }
  const CARB_AFFILIATES = [
    {
      title: 'Escali Primo Digital Food Scale',
      desc: 'Rice, oats, and fruit only hit the gram target if the portion is weighed.',
      query: 'Escali Primo Digital Food Scale',
      image: '/assets/aff/food-scale.svg',
    },
    {
      title: 'Meal prep containers',
      desc: 'Split the daily carb grams across boxes so lunch is already on target.',
      query: 'Prep Naturals glass meal prep containers',
      image: '/assets/aff/meal-prep.svg',
    },
    {
      title: 'Rolled oats and carb staples',
      desc: 'A repeatable carb source makes the daily gram target easier to hit.',
      query: 'rolled oats bulk',
      image: '/assets/aff/oats.svg',
    },
    {
      title: 'Macro tracking notebook',
      desc: 'Write the daily carb, fiber, and per-meal numbers where you actually cook.',
      query: 'macro tracking food journal notebook',
      image: '/assets/aff/notebook.svg',
    },
  ];

  (function () {
    const state = {
      calorieMode: 'kcal',
      units: 'imperial',
      gender: 'male',
      kcal: 2200,
      age: 30,
      weightKg: 70,
      heightCm: 175,
      activity: 'moderate',
      goal: 'maintain',
      diet: 'balanced',
      meals: 3,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[carb] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.kcal = parseFloat($('carb-kcal').value) || 0;
      state.age = parseFloat($('carb-age').value) || 0;
      state.activity = $('carb-activity').value || 'moderate';
      if (state.calorieMode === 'stats') {
        const w = parseFloat($('carb-weight').value) || 0;
        state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
        if (state.units === 'metric') {
          state.heightCm = parseFloat($('carb-height-cm').value) || 0;
        } else {
          const ft = parseFloat($('carb-height-ft').value) || 0;
          const inch = parseFloat($('carb-height-in').value) || 0;
          state.heightCm = ftInToCm(ft, inch);
        }
      } else {
        const w = parseFloat($('carb-weight-optional').value) || 0;
        state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      }
    }

    function updateModeDisplay() {
      $('carb-mode-kcal').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.calorieMode === 'kcal' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('carb-mode-stats').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.calorieMode === 'stats' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('carb-kcal-row').classList.toggle('hidden', state.calorieMode !== 'kcal');
      $('carb-stats-block').classList.toggle('hidden', state.calorieMode !== 'stats');
      $('carb-weight-optional-row').classList.toggle('hidden', state.calorieMode === 'stats');
    }

    function updateUnitDisplay() {
      $('carb-weight-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('carb-weight-optional-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('carb-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('carb-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('carb-height-metric-row').classList.toggle('hidden', state.units !== 'metric');
      $('carb-height-imperial-row').classList.toggle('hidden', state.units === 'metric');
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.carb-gender-btn').forEach(function (b) {
        const active = b.dataset.carbGender === state.gender;
        b.className = 'carb-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function updateGoalDisplay() {
      document.querySelectorAll('.carb-goal-btn').forEach(function (b) {
        const active = b.dataset.carbGoal === state.goal;
        b.className = 'carb-goal-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function updateDietDisplay() {
      document.querySelectorAll('.carb-diet-btn').forEach(function (b) {
        const active = b.dataset.carbDiet === state.diet;
        b.className = 'carb-diet-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function updateMealsDisplay() {
      document.querySelectorAll('.carb-meals-btn').forEach(function (b) {
        const active = parseInt(b.dataset.carbMeals, 10) === state.meals;
        b.className = 'carb-meals-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function currentGoalMode() {
      return window.VitalDashPlan ? VitalDashPlan.getGoalMode() : carbModeFromGoal(state.goal);
    }

    function maintenanceKcal() {
      if (state.calorieMode === 'kcal') return state.kcal > 0 ? state.kcal : null;
      if (state.weightKg <= 0 || state.heightCm <= 0 || state.age <= 0) return null;
      const bmr = calcBMR(state.weightKg, state.heightCm, state.age, state.gender);
      return calcTDEE(bmr, activityMultiplier(state.activity));
    }

    function clearResults() {
      $('carb-grams').textContent = '--';
      $('carb-kcal-readout').textContent = '-- kcal target';
      $('carb-from-kcal').textContent = '--';
      $('carb-pct').textContent = '--';
      $('carb-per-meal').textContent = '--';
      $('carb-fiber').textContent = '--';
    }

    function compute() {
      const mode = currentGoalMode();
      state.goal = carbGoalFromMode(mode, state.goal);
      updateGoalDisplay();
      const maintain = maintenanceKcal();
      const target = maintain ? calorieTargetForGoal(maintain, mode) : null;
      const plan = target ? carbPlan(target, state.diet, state.goal, state.meals, state.weightKg) : null;
      if (!plan) {
        clearResults();
        if (window.VitalDashPlan) VitalDashPlan.update({ ready: false, goalMode: mode, title: 'Carb Calculator', path: '/carb-calculator' });
        return;
      }
      $('carb-grams').textContent = String(plan.grams);
      $('carb-kcal-readout').textContent = Math.round(target).toLocaleString() + ' kcal target';
      $('carb-from-kcal').textContent = plan.kcal.toLocaleString() + ' kcal';
      $('carb-pct').textContent = plan.pct + '%';
      $('carb-per-meal').textContent = plan.perMeal + ' g x ' + plan.meals;
      $('carb-fiber').textContent = plan.fiber + ' g';
      const pace = mode === 'cut' ? 'Cut: maintenance minus 500' : (mode === 'bulk' ? 'Lean bulk: maintenance plus 300' : (state.goal === 'endurance' ? 'Endurance: maintenance calories, higher carb share' : 'Maintenance calories'));
      if (window.VitalDashPlan) {
        VitalDashPlan.update({
          ready: true,
          goalMode: mode,
          title: 'Carb Calculator',
          path: '/carb-calculator',
          calories: target,
          protein: plan.protein,
          carbs: plan.grams,
          fat: plan.fat,
          pace: pace,
          timeline: plan.fiber + ' g fiber · ' + plan.perMeal + ' g carbs x ' + plan.meals + ' meals',
        });
      }
    }

    function renderAffiliates() {
      renderCompactAffiliates('carb-affiliate-row', CARB_AFFILIATES, buildAmazonUrlCarb);
    }

    function recompute() {
      readInputs();
      compute();
    }

    function setCalorieMode(mode) {
      state.calorieMode = mode;
      updateModeDisplay();
      recompute();
    }

    function setUnits(units) {
      if (units === state.units) return;
      const pairs = [
        ['carb-weight', true],
        ['carb-weight-optional', true],
      ];
      pairs.forEach(function (pair) {
        const el = $(pair[0]);
        const w = parseFloat(el.value);
        if (!isNaN(w) && w > 0) el.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      });
      if (units === 'metric') {
        const ft = parseFloat($('carb-height-ft').value) || 0;
        const inch = parseFloat($('carb-height-in').value) || 0;
        $('carb-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('carb-height-cm').value) || 0;
        const hi = cmToFtIn(cm);
        $('carb-height-ft').value = String(hi.ft);
        $('carb-height-in').value = String(hi.in);
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_carb_units', units); } catch (e) {}
    }

    function applyQueryKcal() {
      try {
        const params = new URLSearchParams(window.location.search);
        const raw = params.get('tdee') || params.get('kcal');
        if (!raw) return;
        const n = parseFloat(raw);
        if (!isFinite(n) || n < 800 || n > 8000) return;
        $('carb-kcal').value = String(Math.round(n));
      } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_carb_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateModeDisplay();
        updateUnitDisplay();
        updateGenderDisplay();
        updateGoalDisplay();
        updateDietDisplay();
        updateMealsDisplay();
        applyQueryKcal();

        bindOne('carb-mode-kcal', 'click', function () { setCalorieMode('kcal'); });
        bindOne('carb-mode-stats', 'click', function () { setCalorieMode('stats'); });
        bindOne('carb-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('carb-unit-metric', 'click', function () { setUnits('metric'); });
        ['carb-kcal', 'carb-age', 'carb-weight', 'carb-weight-optional', 'carb-height-cm', 'carb-height-ft', 'carb-height-in'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        bindOne('carb-activity', 'change', recompute);
        document.querySelectorAll('.carb-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.carbGender;
            updateGenderDisplay();
            recompute();
          });
        });
        document.querySelectorAll('.carb-goal-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.goal = b.dataset.carbGoal;
            const mode = carbModeFromGoal(state.goal);
            if (window.VitalDashPlan) VitalDashPlan.setGoalMode(mode, true);
            else {
              updateGoalDisplay();
              recompute();
            }
          });
        });
        document.querySelectorAll('.carb-diet-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.diet = b.dataset.carbDiet;
            updateDietDisplay();
            recompute();
          });
        });
        document.querySelectorAll('.carb-meals-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.meals = parseInt(b.dataset.carbMeals, 10) === 4 ? 4 : 3;
            updateMealsDisplay();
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
            calculator: 'carb',
            title: 'Carb Calculator',
            defaultGoal: 'maintain',
            onGoalChange: function () { recompute(); },
          });
        }

        recompute();
        renderAffiliates();
      } catch (err) {
        console.error('[carb] init failed:', err);
      }
    }

    init();
  })();
  </script>
