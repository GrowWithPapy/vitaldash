  <script>
  const AMAZON_TAG_CD = 'growwithpas0e-20';
  function buildAmazonUrl(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_CD;
  }
  const CALORIE_DEFICIT_AFFILIATES = [
    {
      title: 'Escali Primo Digital Food Scale',
      desc: 'Most people underestimate calories by 30%. A scale fixes this for $20.',
      query: 'Escali Primo Digital Food Scale',
      image: '/assets/aff/food-scale.svg',
    },
    {
      title: 'Optimum Nutrition Gold Standard Whey',
      desc: 'Protein preserves muscle during a deficit. The single most important macro to hit.',
      query: 'Optimum Nutrition Gold Standard Whey',
      image: '/assets/aff/whey-protein.svg',
    },
    {
      title: 'Meal prep containers',
      desc: 'Pre-portion meals to remove daily calorie guesswork. Compounds with the food scale.',
      query: 'Prep Naturals glass meal prep containers',
      image: '/assets/aff/meal-prep.svg',
    },
    {
      title: 'Pill organizer for vitamins',
      desc: 'Keep micronutrients consistent during a deficit when food volume drops.',
      query: 'AUVON weekly pill organizer vitamins',
      image: '/assets/aff/vitamins.svg',
    },
  ];

  (function () {
    const state = {
      units: 'imperial',
      tdee: 2500,
      targetLossKg: 4.5,
      timelineWeeks: 12,
      exerciseShare: 0.5,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[calorie-deficit] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.tdee = parseFloat($('cd-tdee').value) || 0;
      const lossInput = parseFloat($('cd-loss').value) || 0;
      state.targetLossKg = state.units === 'imperial' ? lossInput / 2.20462 : lossInput;
      state.timelineWeeks = parseFloat($('cd-timeline').value) || 0;
      state.exerciseShare = (parseFloat($('cd-split').value) || 0) / 100;
    }

    function updateUnitDisplay() {
      const unit = state.units === 'imperial' ? 'lb' : 'kg';
      $('cd-loss-unit').textContent = unit;
      $('cd-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('cd-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
    }

    const BAR_COLOR = {
      mild: 'bg-emerald-300',
      moderate: 'bg-emerald-400',
      aggressive: 'bg-amber-300',
      dangerous: 'bg-red-400',
      none: 'bg-white/30',
    };

    const BADGE_COLOR = {
      mild: 'bg-emerald-200/30 border-emerald-200/50 text-emerald-50',
      moderate: 'bg-emerald-200/30 border-emerald-200/50 text-emerald-50',
      aggressive: 'bg-amber-200/30 border-amber-200/50 text-amber-50',
      dangerous: 'bg-red-200/30 border-red-200/50 text-red-50',
      none: 'bg-white/20 border-white/30 text-white',
    };

    function currentGoal() {
      return window.VitalDashPlan ? VitalDashPlan.getGoalMode() : 'cut';
    }

    function publishPlan(plan) {
      if (window.VitalDashPlan) VitalDashPlan.update(plan);
    }

    function compute() {
      const dailyDeficit = deficitFromTimeline(state.targetLossKg, state.timelineWeeks);
      const mode = currentGoal();

      if (!dailyDeficit || !state.tdee || dailyDeficit > state.tdee) {
        $('cd-deficit-value').textContent = '--';
        $('cd-safety-badge').textContent = 'Set inputs';
        $('cd-safety-badge').className = 'inline-block px-2 py-0.5 text-xs font-semibold rounded-full border ' + BADGE_COLOR.none;
        $('cd-safety-note').textContent = 'Enter your TDEE, target loss, and timeline.';
        $('cd-eat').textContent = '-- kcal/day';
        $('cd-burn').textContent = '-- kcal/day';
        $('cd-target-intake').textContent = '-- kcal/day';
        $('cd-deficit-bar').style.width = '0%';
        $('cd-deficit-bar').className = 'h-full rounded-full transition-all duration-300 ' + BAR_COLOR.none;
        updateComparisonTable(state.targetLossKg, state.tdee);
        publishPlan({ ready: false, goalMode: mode, title: 'Calorie Deficit Calculator', path: '/calorie-deficit-calculator' });
        return;
      }

      const safety = deficitSafetyLevel(dailyDeficit, state.tdee);
      const split = dietExerciseSplit(dailyDeficit, state.exerciseShare);
      const cutIntake = state.tdee - split.fromDiet;
      const targetIntake = calorieTargetForGoal(state.tdee, mode, cutIntake);
      const deficitPct = (dailyDeficit / state.tdee) * 100;

      $('cd-deficit-value').textContent = Math.round(dailyDeficit).toLocaleString();
      $('cd-safety-badge').textContent = safety.label;
      $('cd-safety-badge').className = 'inline-block px-2 py-0.5 text-xs font-semibold rounded-full border ' + (BADGE_COLOR[safety.level] || BADGE_COLOR.none);
      $('cd-safety-note').textContent = safety.note;
      $('cd-eat').textContent = Math.round(split.fromDiet).toLocaleString() + ' kcal/day';
      $('cd-burn').textContent = Math.round(split.fromExercise).toLocaleString() + ' kcal/day';
      $('cd-target-intake').textContent = Math.round(targetIntake).toLocaleString() + ' kcal/day';

      // Bar fills 100% width when deficit hits 30% of TDEE.
      $('cd-deficit-bar').style.width = Math.min(100, (deficitPct / 30) * 100) + '%';
      $('cd-deficit-bar').className = 'h-full rounded-full transition-all duration-300 ' + (BAR_COLOR[safety.level] || BAR_COLOR.none);

      $('cd-split-readout').textContent = Math.round(state.exerciseShare * 100) + '% from exercise';

      updateComparisonTable(state.targetLossKg, state.tdee);

      const pace = mode === 'cut'
        ? Math.round(dailyDeficit).toLocaleString() + ' kcal/day deficit'
        : (mode === 'bulk' ? 'Lean bulk: TDEE + 300 kcal' : 'Maintenance: eat at TDEE');
      const timeline = mode === 'cut' ? state.timelineWeeks + ' week timeline' : null;
      publishPlan({
        ready: true,
        goalMode: mode,
        title: 'Calorie Deficit Calculator',
        path: '/calorie-deficit-calculator',
        calories: targetIntake,
        pace: pace,
        timeline: timeline,
      });
    }

    function updateComparisonTable(targetLossKg, tdee) {
      if (!tdee || !targetLossKg) {
        for (let i = 0; i < 3; i++) {
          const row = $('cd-row-' + i);
          if (!row) continue;
          row.querySelector('.cd-deficit-cell').textContent = '--';
          row.querySelector('.cd-weekly-cell').textContent = '--';
          row.querySelector('.cd-timeline-cell').textContent = '--';
        }
        return;
      }
      const levels = [0.10, 0.20, 0.25];
      levels.forEach(function (pct, i) {
        const deficit = tdee * pct;
        const weeks = timelineFromDeficit(targetLossKg, deficit);
        const weeklyKg = (deficit * 7) / 7700;
        const weeklyDisplay = state.units === 'imperial'
          ? (weeklyKg * 2.20462).toFixed(2) + ' lb/wk'
          : weeklyKg.toFixed(2) + ' kg/wk';
        const row = $('cd-row-' + i);
        if (!row) return;
        row.querySelector('.cd-deficit-cell').textContent = Math.round(deficit).toLocaleString() + ' kcal/day';
        row.querySelector('.cd-weekly-cell').textContent = weeklyDisplay;
        row.querySelector('.cd-timeline-cell').textContent = weeks ? weeks.toFixed(1) + ' weeks' : '--';
      });
    }

    function renderAffiliates() {
      const row = $('cd-affiliate-row');
      if (!row) return;
      row.innerHTML = CALORIE_DEFICIT_AFFILIATES.map(function (item) {
        const url = buildAmazonUrl(item.query);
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

    function applyTdeeFromQuery() {
      try {
        const params = new URLSearchParams(window.location.search);
        const raw = params.get('tdee');
        if (!raw) return;
        const tdee = parseFloat(raw);
        if (!isFinite(tdee) || tdee < 800 || tdee > 8000) return;
        const el = $('cd-tdee');
        if (el) el.value = String(Math.round(tdee));
      } catch (e) {}
    }

    function recompute() {
      readInputs();
      compute();
    }

    function setUnits(units) {
      if (units === state.units) return;
      const lossEl = $('cd-loss');
      const v = parseFloat(lossEl.value);
      if (!isNaN(v) && v > 0) {
        lossEl.value = units === 'metric' ? (v / 2.20462).toFixed(1) : (v * 2.20462).toFixed(1);
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_cd_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_cd_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        applyTdeeFromQuery();

        bindOne('cd-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('cd-unit-metric', 'click', function () { setUnits('metric'); });
        ['cd-tdee', 'cd-loss', 'cd-timeline', 'cd-split'].forEach(function (id) {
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

        if (window.VitalDashPlan) {
          VitalDashPlan.bind({
            calculator: 'calorie-deficit',
            title: 'Calorie Deficit Calculator',
            defaultGoal: 'cut',
            onGoalChange: function () { recompute(); },
          });
        }

        recompute();
        renderAffiliates();
      } catch (err) {
        console.error('[calorie-deficit] init failed:', err);
      }
    }

    init();
  })();
  </script>
