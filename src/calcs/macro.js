  <script>
  const AMAZON_TAG_MACRO = 'growwithpas0e-20';
  function buildAmazonUrlMacro(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_MACRO;
  }
  const MACRO_AFFILIATES = [
    {
      title: 'Escali Primo Digital Food Scale',
      desc: 'Gram targets only work if portions are weighed. Eyeballing protein is how macros drift.',
      query: 'Escali Primo Digital Food Scale',
      image: '/assets/aff/food-scale.svg',
    },
    {
      title: 'Meal prep containers',
      desc: 'Split the daily grams across boxes so lunch is already on target.',
      query: 'Prep Naturals glass meal prep containers',
      image: '/assets/aff/meal-prep.svg',
    },
    {
      title: 'Optimum Nutrition Gold Standard Whey',
      desc: 'The fastest way to close a protein gap without blowing the calorie budget.',
      query: 'Optimum Nutrition Gold Standard Whey',
      image: '/assets/aff/whey-protein.svg',
    },
    {
      title: 'Measuring cups and spoons',
      desc: 'Useful for oils, rice, and oats when a scale is not on the counter.',
      query: 'OXO stainless steel measuring cups spoons set',
      image: '/assets/aff/measuring-cups.svg',
    },
  ];

  (function () {
    const state = {
      units: 'imperial',
      kcal: 2200,
      weightKg: 70,
      goal: 'maintain',
      diet: 'balanced',
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[macro] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.kcal = parseFloat($('macro-kcal').value) || 0;
      const w = parseFloat($('macro-weight').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
    }

    function updateUnitDisplay() {
      $('macro-weight-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('macro-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('macro-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
    }

    function updateGoalDisplay() {
      document.querySelectorAll('.macro-goal-btn').forEach(function (b) {
        const active = b.dataset.macroGoal === state.goal;
        b.className = 'macro-goal-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function updateDietDisplay() {
      document.querySelectorAll('.macro-diet-btn').forEach(function (b) {
        const active = b.dataset.macroDiet === state.diet;
        b.className = 'macro-diet-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function setMacro(prefix, item) {
      $(prefix + '-g').textContent = item ? item.g + ' g' : '--';
      $(prefix + '-meta').textContent = item ? item.kcal + ' kcal · ' + item.pct + '%' : '-- kcal · --%';
    }

    function currentGoal() {
      return window.VitalDashPlan ? VitalDashPlan.getGoalMode() : 'maintain';
    }

    function publishPlan(plan) {
      if (window.VitalDashPlan) VitalDashPlan.update(plan);
    }

    function syncGoalFromMode(mode) {
      state.goal = macroGoalFromMode(mode);
      updateGoalDisplay();
    }

    function compute() {
      const mode = currentGoal();
      syncGoalFromMode(mode);
      const target = calorieTargetForGoal(state.kcal, mode);
      const plan = target ? macroPlan(target, state.weightKg, state.goal, state.diet) : null;
      if (!plan) {
        $('macro-kcal-readout').textContent = '-- kcal target';
        setMacro('macro-p', null);
        setMacro('macro-c', null);
        setMacro('macro-f', null);
        publishPlan({ ready: false, goalMode: mode, title: 'Macro Calculator', path: '/macro-calculator' });
        return;
      }
      $('macro-kcal-readout').textContent = Math.round(target).toLocaleString() + ' kcal target';
      setMacro('macro-p', plan.protein);
      setMacro('macro-c', plan.carbs);
      setMacro('macro-f', plan.fat);
      $('macro-bar-p').style.width = plan.protein.pct + '%';
      $('macro-bar-c').style.width = plan.carbs.pct + '%';
      $('macro-bar-f').style.width = plan.fat.pct + '%';
      const floor = Math.round(proteinFloorGrams(state.weightKg, state.goal, state.diet));
      $('macro-floor-note').textContent = 'Protein floor for this goal: ' + floor + ' g. The split rises to that floor if needed.';
      publishPlan({
        ready: true,
        goalMode: mode,
        title: 'Macro Calculator',
        path: '/macro-calculator',
        calories: target,
        protein: plan.protein.g,
        carbs: plan.carbs.g,
        fat: plan.fat.g,
        pace: mode === 'cut' ? 'Cut: entered calories minus 500' : (mode === 'bulk' ? 'Lean bulk: entered calories plus 300' : 'Entered calories treated as maintenance'),
      });
    }

    function renderAffiliates() {
      const row = $('macro-affiliate-row');
      if (!row) return;
      row.innerHTML = MACRO_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlMacro(item.query);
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
      const weightEl = $('macro-weight');
      const w = parseFloat(weightEl.value);
      if (!isNaN(w) && w > 0) {
        weightEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_macro_units', units); } catch (e) {}
    }

    function applyQueryKcal() {
      try {
        const params = new URLSearchParams(window.location.search);
        const raw = params.get('tdee') || params.get('kcal');
        if (!raw) return;
        const n = parseFloat(raw);
        if (!isFinite(n) || n < 800 || n > 8000) return;
        $('macro-kcal').value = String(Math.round(n));
      } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_macro_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        updateGoalDisplay();
        updateDietDisplay();
        applyQueryKcal();

        bindOne('macro-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('macro-unit-metric', 'click', function () { setUnits('metric'); });
        ['macro-kcal', 'macro-weight'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.macro-goal-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            const g = b.dataset.macroGoal;
            const mode = g === 'lose' ? 'cut' : (g === 'build' ? 'bulk' : 'maintain');
            if (window.VitalDashPlan) VitalDashPlan.setGoalMode(mode, true);
            else {
              state.goal = g;
              updateGoalDisplay();
              recompute();
            }
          });
        });
        document.querySelectorAll('.macro-diet-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.diet = b.dataset.macroDiet;
            updateDietDisplay();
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
            calculator: 'macro',
            title: 'Macro Calculator',
            defaultGoal: 'maintain',
            onGoalChange: function () { recompute(); },
          });
        }

        recompute();
        renderAffiliates();
      } catch (err) {
        console.error('[macro] init failed:', err);
      }
    }

    init();
  })();
  </script>
