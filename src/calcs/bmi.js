  <script>
  const AMAZON_TAG_BMI = 'growwithpas0e-20';
  function buildAmazonUrlBMI(query) {
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&tag=' + AMAZON_TAG_BMI;
  }
  const BMI_AFFILIATES = [
    {
      title: 'Withings Body Smart Scale',
      desc: 'Watch the weekly average instead of one noisy morning weigh-in.',
      query: 'Withings Body Smart Scale',
      image: '/assets/aff/smart-scale.svg',
    },
    {
      title: 'Body measuring tape',
      desc: 'Waist size catches changes that BMI can miss.',
      query: 'body measuring tape measure',
      image: '/assets/aff/measuring-tape.svg',
    },
    {
      title: 'Skinfold calipers',
      desc: 'A cheap body-fat check when you want more than a BMI category.',
      query: 'skinfold body fat calipers',
      image: '/assets/aff/calipers.svg',
    },
    {
      title: 'Fitbit Charge 6',
      desc: 'Daily steps and activity context for the habits that move BMI over months.',
      query: 'Fitbit Charge 6 fitness tracker',
      image: '/assets/aff/fitness-tracker.svg',
    },
  ];

  const BMI_BANDS = {
    18.5: 'Normal starts',
    25: 'Overweight starts',
    30: 'Obese starts',
    35: 'Class II obese',
    40: 'Class III obese',
  };

  (function () {
    const state = {
      units: 'imperial',
      gender: 'male',
      weightKg: 70,
      heightCm: 175,
    };

    function $(id) { return document.getElementById(id); }

    function bindOne(id, event, handler) {
      const el = $(id);
      if (!el) { console.warn('[bmi] missing element:', id); return; }
      el.addEventListener(event, handler);
    }

    function readInputs() {
      const w = parseFloat($('bmi-weight').value) || 0;
      state.weightKg = state.units === 'imperial' ? lbToKg(w) : w;
      if (state.units === 'metric') {
        state.heightCm = parseFloat($('bmi-height-cm').value) || 0;
      } else {
        const ft = parseFloat($('bmi-height-ft').value) || 0;
        const inch = parseFloat($('bmi-height-in').value) || 0;
        state.heightCm = ftInToCm(ft, inch);
      }
    }

    function updateUnitDisplay() {
      $('bmi-weight-unit').textContent = state.units === 'imperial' ? 'lb' : 'kg';
      $('bmi-unit-imperial').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'imperial' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('bmi-unit-metric').className = 'px-3 py-1.5 rounded-md transition-all ' + (state.units === 'metric' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500');
      $('bmi-height-metric-row').classList.toggle('hidden', state.units !== 'metric');
      $('bmi-height-imperial-row').classList.toggle('hidden', state.units === 'metric');
    }

    function updateGenderDisplay() {
      document.querySelectorAll('.bmi-gender-btn').forEach(function (b) {
        const active = b.dataset.bmiGender === state.gender;
        b.className = 'bmi-gender-btn px-2 py-2 rounded-md transition-all ' + (active ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700');
      });
    }

    function formatWeight(kg) {
      if (state.units === 'imperial') return kgToLb(kg).toFixed(1) + ' lb';
      return kg.toFixed(1) + ' kg';
    }

    function markerLeft(bmi) {
      const clamped = Math.max(16, Math.min(40, bmi));
      return ((clamped - 16) / 24) * 100;
    }

    function resetOutputs() {
      $('bmi-value').textContent = '--';
      $('bmi-badge').textContent = '--';
      $('bmi-note').textContent = 'WHO adult categories.';
      $('bmi-healthy').textContent = '--';
      $('bmi-ideal').textContent = '--';
      $('bmi-marker').classList.add('hidden');
      $('bmi-ibw-table').innerHTML = '';
      $('bmi-chart-table').innerHTML = '';
    }

    function compute() {
      const valid = state.weightKg > 0 && state.heightCm > 0;
      if (!valid) {
        resetOutputs();
        return;
      }
      const bmi = calcBMI(state.weightKg, state.heightCm);
      const cat = bmiCategory(bmi);
      const range = idealWeightRange(state.heightCm);
      const heightIn = cmToIn(state.heightCm);
      const ibw = idealBodyWeightRangeKg(heightIn, state.gender);

      $('bmi-value').textContent = bmi.toFixed(1);
      $('bmi-badge').textContent = cat.label;
      $('bmi-note').textContent = cat.note;
      $('bmi-healthy').textContent = formatWeight(range.min) + ' to ' + formatWeight(range.max);
      $('bmi-ideal').textContent = ibw ? formatWeight(ibw.minKg) + ' to ' + formatWeight(ibw.maxKg) : '--';

      const marker = $('bmi-marker');
      marker.classList.remove('hidden');
      marker.style.left = markerLeft(bmi) + '%';

      if (ibw) {
        const names = [
          ['Devine', ibw.formulasKg.devine],
          ['Robinson', ibw.formulasKg.robinson],
          ['Miller', ibw.formulasKg.miller],
          ['Hamwi', ibw.formulasKg.hamwi],
        ];
        $('bmi-ibw-table').innerHTML = names.map(function (row) {
          return '<tr class="border-b border-slate-100 dark:border-slate-800"><td class="py-2 pr-3">' + row[0] + '</td><td class="py-2 tabular-nums font-medium">' + formatWeight(row[1]) + '</td></tr>';
        }).join('');
      }

      $('bmi-chart-table').innerHTML = bmiChartRows(state.heightCm).map(function (row) {
        return '<tr class="border-b border-slate-100 dark:border-slate-800"><td class="py-2 pr-3 tabular-nums">' + row.bmi + '</td><td class="py-2 pr-3 tabular-nums font-medium">' + formatWeight(row.weightKg) + '</td><td class="py-2">' + (BMI_BANDS[row.bmi] || '') + '</td></tr>';
      }).join('');
    }

    function renderAffiliates() {
      const row = $('bmi-affiliate-row');
      if (!row) return;
      row.innerHTML = BMI_AFFILIATES.map(function (item) {
        const url = buildAmazonUrlBMI(item.query);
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
      const weightEl = $('bmi-weight');
      const w = parseFloat(weightEl.value);
      if (!isNaN(w) && w > 0) {
        weightEl.value = units === 'metric' ? lbToKg(w).toFixed(1) : kgToLb(w).toFixed(1);
      }
      if (units === 'metric') {
        const ft = parseFloat($('bmi-height-ft').value) || 0;
        const inch = parseFloat($('bmi-height-in').value) || 0;
        $('bmi-height-cm').value = ftInToCm(ft, inch).toFixed(1);
      } else {
        const cm = parseFloat($('bmi-height-cm').value) || 0;
        const converted = cmToFtIn(cm);
        $('bmi-height-ft').value = converted.ft;
        $('bmi-height-in').value = converted.in;
      }
      state.units = units;
      updateUnitDisplay();
      recompute();
      try { localStorage.setItem('vd_bmi_units', units); } catch (e) {}
    }

    function init() {
      try {
        let savedUnits = 'imperial';
        try { savedUnits = localStorage.getItem('vd_bmi_units') || 'imperial'; } catch (e) {}
        state.units = savedUnits;
        updateUnitDisplay();
        updateGenderDisplay();

        bindOne('bmi-unit-imperial', 'click', function () { setUnits('imperial'); });
        bindOne('bmi-unit-metric', 'click', function () { setUnits('metric'); });
        ['bmi-weight', 'bmi-height-cm', 'bmi-height-ft', 'bmi-height-in'].forEach(function (id) {
          bindOne(id, 'input', recompute);
          bindOne(id, 'change', recompute);
        });
        document.querySelectorAll('.bmi-gender-btn').forEach(function (b) {
          b.addEventListener('click', function () {
            state.gender = b.dataset.bmiGender;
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
        console.error('[bmi] init failed:', err);
      }
    }

    init();
  })();
  </script>
