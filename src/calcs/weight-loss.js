  <script>
  const AMAZON_TAG_WL = 'growwithpas0e-20';
  function buildAmazonUrlWL(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_WL;
  }
  const WL_AFFILIATES = [
    {
      title: 'Withings Body Smart Scale',
      desc: 'Daily weigh-ins make the weekly average that tells you if the pace is real.',
      query: 'Withings Body Smart Scale',
      image: '/assets/aff/smart-scale.svg',
    },
    {
      title: 'Escali Primo Digital Food Scale',
      desc: 'A calorie target only holds if portions are weighed, not guessed.',
      query: 'Escali Primo Digital Food Scale',
      image: '/assets/aff/food-scale.svg',
    },
    {
      title: 'Meal prep containers',
      desc: 'Pre-portion meals so the deficit survives a busy week.',
      query: 'Prep Naturals glass meal prep containers',
      image: '/assets/aff/meal-prep.svg',
    },
    {
      title: 'Optimum Nutrition Gold Standard Whey',
      desc: 'Protein helps keep the loss closer to fat than muscle.',
      query: 'Optimum Nutrition Gold Standard Whey',
      image: '/assets/aff/whey-protein.svg',
    },
  ];

  (function () {
    const state = {
      units: 'imperial',
      gender: 'male',
      age: 30,
      weightKg: 86,
      goalKg: 75,
      heightCm: 175,
      activity: 'moderate',
      pace: '1',
      customDeficit: 500,
      tdee: 0,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[weight-loss] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.age = parseFloat($('wl-age').value) || 0;
      const w = parseFloat($('wl-weight').value) || 0;
      const g = parseFloat($('wl-goal').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      state.goalKg = state.units === 'imperial' ? lbToKg(g) : g;
      if (state.units === 'metric') {
        state.heightCm = parseFloat($('wl-height-cm').value) || 0;
      } else {
        const ft = parseFloat($('wl-height-ft').value) || 0;
        const inch = parseFloat($('wl-height-in').value) || 0;
        state.heightCm = ftInToCm(ft, inch);
      }
      state.activity = $('wl-activity').value || 'moderate';
      state.pace = $('wl-pace').value || '1';
      state.customDeficit = parseFloat($('wl-deficit').value) || 0;
    }

    function updateUnitDisplay() {
      const unit = state.units === 'imperial' ? 'lb' : 'kg';
      $('wl-weight-unit').textContent = unit;
      $('wl-goal-unit').textContent = unit;
      $('wl-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('wl-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('wl-height-metric-row').classList.toggle('hidden', state.units !== 'metric');
      $('wl-height-imperial-row').classList.toggle('hidden', state.units === 'metric');
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.wl-gender-btn').forEach(function (b) {
        const active = b.dataset.wlGender === state.gender;
        b.className = 'wl-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function fmt(n) { return Math.round(n).toLocaleString(); }

    function formatWeight(kg) {
      if (state.units === 'imperial') return kgToLb(kg).toFixed(1) + ' lb';
      return kg.toFixed(1) + ' kg';
    }

    function formatDate(d) {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function currentGoal() {
      return window.VitalDashPlan ? VitalDashPlan.getGoalMode() : 'cut';
    }

    function publishPlan(plan) {
      if (window.VitalDashPlan) VitalDashPlan.update(plan);
    }

    function resetOutputs() {
      $('wl-goal-date').textContent = '--';
      $('wl-weeks').textContent = 'Enter a goal below current weight.';
      $('wl-to-lose').textContent = '--';
      $('wl-pct').textContent = '--';
      $('wl-tdee').textContent = '--';
      $('wl-target').textContent = '--';
      $('wl-warning').classList.add('hidden');
      $('wl-milestones').innerHTML = '';
      $('wl-deficit-cta').href = '/calorie-deficit-calculator';
      state.tdee = 0;
      publishPlan({ ready: false, goalMode: currentGoal(), title: 'Weight Loss Calculator', path: '/weight-loss-calculator' });
    }

    function compute() {
      const mode = currentGoal();
      const valid = state.weightKg > 0 && state.goalKg > 0 && state.heightCm > 0 && state.age > 0 && state.goalKg < state.weightKg;
      if (!valid) {
        resetOutputs();
        return;
      }

      const bmr = calcBMR(state.weightKg, state.heightCm, state.age, state.gender);
      const tdee = calcTDEE(bmr, activityMultiplier(state.activity));
      state.tdee = Math.round(tdee);

      const lossKg = state.weightKg - state.goalKg;
      let dailyDeficit;
      let weeklyKg;
      if (state.pace === 'custom') {
        dailyDeficit = state.customDeficit;
        weeklyKg = (dailyDeficit * 7) / KCAL_PER_KG;
      } else {
        const weeklyLb = parseFloat(state.pace) || 1;
        dailyDeficit = dailyDeficitFromWeeklyPaceLb(weeklyLb);
        weeklyKg = lbToKg(weeklyLb);
      }

      if (!dailyDeficit || dailyDeficit <= 0 || !weeklyKg || weeklyKg <= 0) {
        resetOutputs();
        return;
      }

      const weeks = weeksToGoalFromPace(lossKg, weeklyKg);
      const goalDate = addDays(new Date(), weeks * 7);
      const pct = weightLossPercent(state.weightKg, state.goalKg);
      const rawTarget = tdee - dailyDeficit;
      const floor = calorieSafetyFloor(state.gender);
      const target = calorieTargetForGoal(tdee, mode, rawTarget);
      const kicker = $('wl-goal-kicker');

      if (mode === 'cut') {
        if (kicker) kicker.textContent = 'Estimated goal date';
        $('wl-goal-date').textContent = formatDate(goalDate);
        $('wl-weeks').textContent = weeks.toFixed(1) + ' weeks at this pace.';
      } else if (mode === 'maintain') {
        if (kicker) kicker.textContent = 'Maintenance target';
        $('wl-goal-date').textContent = fmt(target);
        $('wl-weeks').textContent = 'Hold weight at TDEE. No loss date in maintain mode.';
      } else {
        if (kicker) kicker.textContent = 'Lean bulk target';
        $('wl-goal-date').textContent = fmt(target);
        $('wl-weeks').textContent = 'TDEE plus 300 kcal. Goal date applies in Cut mode.';
      }
      $('wl-to-lose').textContent = formatWeight(lossKg);
      $('wl-pct').textContent = pct.toFixed(1) + '%';
      $('wl-tdee').textContent = fmt(tdee) + ' kcal';
      $('wl-target').textContent = fmt(target) + ' kcal';

      const warn = $('wl-warning');
      if (mode === 'cut' && target < floor) {
        warn.classList.remove('hidden');
        warn.textContent = 'Target is under the ' + floor + ' kcal safety floor. Slow the pace or add activity before eating this low.';
      } else if (mode === 'cut' && dailyDeficit / tdee > 0.25) {
        warn.classList.remove('hidden');
        warn.textContent = 'This deficit is above 25% of TDEE. That pace is hard to hold and raises muscle-loss risk.';
      } else {
        warn.classList.add('hidden');
      }

      const halfWeek = weeks / 2;
      const marks = [
        { label: 'Week 4', week: 4 },
        { label: 'Week 8', week: 8 },
        { label: 'Halfway', week: halfWeek },
        { label: 'Goal', week: weeks },
      ];
      $('wl-milestones').innerHTML = marks.map(function (m) {
        if (m.week > weeks + 0.05 && m.label !== 'Goal' && m.label !== 'Halfway') {
          return '<li class="flex justify-between gap-3 opacity-70"><span>' + m.label + '</span><span>After goal</span></li>';
        }
        const wKg = weightAtWeek(state.weightKg, weeklyKg, m.week, state.goalKg);
        const date = addDays(new Date(), m.week * 7);
        return '<li class="flex justify-between gap-3"><span>' + m.label + ' · ' + formatDate(date) + '</span><span class="font-semibold tabular-nums">' + formatWeight(wKg) + '</span></li>';
      }).join('');

      $('wl-deficit-cta').href = '/calorie-deficit-calculator?tdee=' + state.tdee;

      const macros = window.VitalDashPlan ? VitalDashPlan.macrosFor(target, state.weightKg, mode) : null;
      const paceLabel = state.pace === 'custom'
        ? Math.round(dailyDeficit) + ' kcal/day deficit'
        : state.pace + ' lb / week';
      publishPlan({
        ready: true,
        goalMode: mode,
        title: 'Weight Loss Calculator',
        path: '/weight-loss-calculator',
        calories: target,
        protein: macros ? macros.protein.g : null,
        carbs: macros ? macros.carbs.g : null,
        fat: macros ? macros.fat.g : null,
        pace: mode === 'cut' ? paceLabel : (mode === 'bulk' ? 'Lean bulk: TDEE + 300 kcal' : 'Maintain at TDEE'),
        timeline: mode === 'cut' ? ('Goal date ' + formatDate(goalDate) + ', ' + weeks.toFixed(1) + ' weeks') : null,
      });
    }

    function renderAffiliates() {
      const row = $('wl-affiliate-row');
      if (!row) return;
      row.innerHTML = WL_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlWL(item.query);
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
      $('wl-custom-row').classList.toggle('hidden', state.pace !== 'custom');
      compute();
    }

    function setUnits(units) {
      if (units === state.units) return;
      ['wl-weight', 'wl-goal'].forEach(function (id) {
        const el = $(id);
        const v = parseFloat(el.value);
        if (!isNaN(v) && v > 0) {
          el.value = units === 'metric' ? lbToKg(v).toFixed(1) : kgToLb(v).toFixed(1);
        }
      });
      if (units === 'metric') {
        const ft = parseFloat($('wl-height-ft').value) || 0;
        const inch = parseFloat($('wl-height-in').value) || 0;
        $('wl-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('wl-height-cm').value) || 0;
        const converted = cmToFtIn(cm);
        $('wl-height-ft').value = converted.ft;
        $('wl-height-in').value = converted.in;
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_wl_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_wl_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        updateGenderDisplay();

        bindOne('wl-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('wl-unit-metric', 'click', function () { setUnits('metric'); });
        ['wl-age', 'wl-weight', 'wl-goal', 'wl-height-cm', 'wl-height-ft', 'wl-height-in', 'wl-activity', 'wl-pace', 'wl-deficit'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.wl-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.wlGender;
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
            calculator: 'weight-loss',
            title: 'Weight Loss Calculator',
            defaultGoal: 'cut',
            onGoalChange: function () { recompute(); },
          });
        }

        recompute();
        renderAffiliates();
      } catch (err) {
        console.error('[weight-loss] init failed:', err);
      }
    }

    init();
  })();
  </script>
