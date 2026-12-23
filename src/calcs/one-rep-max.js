  <script>
  const AMAZON_TAG_ORM = 'growwithpas0e-20';
  function buildAmazonUrlORM(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_ORM;
  }
  const ORM_AFFILIATES = [
    {
      title: 'Creatine monohydrate',
      desc: 'The most studied strength supplement. Useful once weekly volume is consistent.',
      query: 'creatine monohydrate powder',
      image: '/assets/aff/creatine.svg',
    },
    {
      title: 'Optimum Nutrition Gold Standard Whey',
      desc: 'Hit daily protein so the extra training load turns into strength, not just fatigue.',
      query: 'Optimum Nutrition Gold Standard Whey',
      image: '/assets/aff/whey-protein.svg',
    },
    {
      title: 'Adjustable dumbbells',
      desc: 'Home loading for accessory work when the barbell percentages are already set.',
      query: 'adjustable dumbbells set',
      image: '/assets/aff/dumbbells.svg',
    },
    {
      title: 'Resistance bands',
      desc: 'Warm-up and rehab work that keeps joints ready for heavy percentage days.',
      query: 'resistance bands set',
      image: '/assets/aff/resistance-bands.svg',
    },
  ];

  const LIFT_LABELS = {
    bench: 'Bench Press',
    squat: 'Squat',
    deadlift: 'Deadlift',
    ohp: 'Overhead Press',
  };

  (function () {
    const state = {
      units: 'imperial',
      weight: 185,
      reps: 5,
      lift: '',
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[one-rep-max] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      state.weight = parseFloat($('orm-weight').value) || 0;
      state.reps = parseInt($('orm-reps').value, 10) || 0;
      state.lift = $('orm-lift').value || '';
    }

    function updateUnitDisplay() {
      const unit = state.units === 'imperial' ? 'lb' : 'kg';
      $('orm-weight-unit').textContent = unit;
      $('orm-value-unit').textContent = unit;
      $('orm-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('orm-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
    }

    function fmtLoad(n) {
      if (!n && n !== 0) return '--';
      return (Math.round(n * 10) / 10).toLocaleString() + ' ' + (state.units === 'imperial' ? 'lb' : 'kg');
    }

    function resetOutputs() {
      $('orm-value').textContent = '--';
      $('orm-epley').textContent = '--';
      $('orm-brzycki').textContent = '--';
      $('orm-lombardi').textContent = '--';
      $('orm-lift-note').textContent = 'Enter weight and reps from a recent set.';
      $('orm-table').innerHTML = '';
    }

    function compute() {
      const valid = state.weight > 0 && state.reps >= 1 && state.reps <= 15;
      if (!valid) {
        resetOutputs();
        return;
      }
      const all = oneRepMaxAll(state.weight, state.reps);
      if (!all) {
        resetOutputs();
        return;
      }
      $('orm-value').textContent = (Math.round(all.primary * 10) / 10).toLocaleString();
      $('orm-epley').textContent = fmtLoad(all.epley);
      $('orm-brzycki').textContent = fmtLoad(all.brzycki);
      $('orm-lombardi').textContent = fmtLoad(all.lombardi);
      const liftName = LIFT_LABELS[state.lift];
      $('orm-lift-note').textContent = liftName
        ? liftName + ' estimate from ' + state.reps + ' reps.'
        : 'Estimate from ' + state.reps + ' reps.';

      const rows = trainingPercentageTable(all.primary);
      $('orm-table').innerHTML = rows.map(function (row) {
        return '<tr class="border-b border-slate-100 dark:border-slate-800">' +
          '<td class="py-2 pr-3 tabular-nums">' + row.percent + '%</td>' +
          '<td class="py-2 pr-3 tabular-nums font-medium">' + fmtLoad(row.weight) + '</td>' +
          '<td class="py-2 pr-3 tabular-nums">' + row.reps + '</td>' +
          '<td class="py-2">' + row.zone + '</td>' +
        '</tr>';
      }).join('');
    }

    function renderAffiliates() {
      const row = $('orm-affiliate-row');
      if (!row) return;
      row.innerHTML = ORM_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlORM(item.query);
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
      const el = $('orm-weight');
      const v = parseFloat(el.value);
      if (!isNaN(v) && v > 0) {
        el.value = units === 'metric' ? lbToKg(v).toFixed(1) : kgToLb(v).toFixed(1);
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_orm_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_orm_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();

        bindOne('orm-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('orm-unit-metric', 'click', function () { setUnits('metric'); });
        ['orm-weight', 'orm-reps', 'orm-lift'].forEach(function (id) {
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
        console.error('[one-rep-max] init failed:', err);
      }
    }

    init();
  })();
  </script>
