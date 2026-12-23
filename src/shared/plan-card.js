  <script>
  (function () {
    const GOAL_ACTIVE = 'vd-goal-btn flex-1 px-2 py-1.5 rounded-md transition-all bg-white text-brand-700 shadow-sm';
    const GOAL_IDLE = 'vd-goal-btn flex-1 px-2 py-1.5 rounded-md transition-all text-white/90 hover:bg-white/10';

    const api = {
      calculator: null,
      title: 'VitalDash Plan',
      defaultGoal: 'maintain',
      goalMode: 'maintain',
      plan: null,
      onGoalChange: null,
      bound: false,
    };

    function $(id) { return document.getElementById(id); }

    function track(eventName) {
      if (typeof window.gtag !== 'function') return;
      window.gtag('event', eventName, {
        calculator: api.calculator || 'site',
        goal_mode: api.goalMode,
      });
    }

    function fmtNum(n) {
      if (n == null || !isFinite(n)) return '--';
      return Math.round(n).toLocaleString();
    }

    function cloneTemplate(id) {
      const tpl = $(id);
      if (!tpl || !tpl.content) return null;
      return tpl.content.cloneNode(true);
    }

    function paintToggle() {
      document.querySelectorAll('.vd-goal-btn').forEach(function (btn) {
        const active = btn.getAttribute('data-vd-goal') === api.goalMode;
        btn.className = active ? GOAL_ACTIVE : GOAL_IDLE;
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    function mountToggle() {
      const host = $('vd-goal-toggle');
      if (!host || host.dataset.mounted === '1') return;
      const node = cloneTemplate('vd-goal-toggle-tpl');
      if (!node) return;
      host.appendChild(node);
      host.dataset.mounted = '1';
      host.querySelectorAll('.vd-goal-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setGoalMode(btn.getAttribute('data-vd-goal'), true);
        });
      });
      paintToggle();
    }

    function mountCard() {
      const host = $('vd-plan-root');
      if (!host || host.dataset.mounted === '1') return;
      const node = cloneTemplate('vd-plan-card-tpl');
      if (!node) return;
      host.appendChild(node);
      host.dataset.mounted = '1';

      const copyBtn = $('vd-plan-copy');
      const dlBtn = $('vd-plan-download');
      if (copyBtn) copyBtn.addEventListener('click', copyPlan);
      if (dlBtn) dlBtn.addEventListener('click', downloadPlan);
    }

    function setStatus(text) {
      const el = $('vd-plan-status');
      if (el) el.textContent = text || '';
    }

    function renderCard() {
      const plan = api.plan;
      const chip = $('vd-plan-goal-chip');
      if (chip) chip.textContent = goalModeLabel(api.goalMode);

      const kcalEl = $('vd-plan-kcal');
      const pEl = $('vd-plan-protein');
      const cEl = $('vd-plan-carbs');
      const fEl = $('vd-plan-fat');
      const extra = $('vd-plan-extra');

      if (!plan || !plan.ready) {
        if (kcalEl) kcalEl.textContent = '--';
        if (pEl) pEl.textContent = '--';
        if (cEl) cEl.textContent = '--';
        if (fEl) fEl.textContent = '--';
        if (extra) { extra.classList.add('hidden'); extra.textContent = ''; }
        return;
      }

      if (kcalEl) {
        kcalEl.textContent = plan.calories != null ? fmtNum(plan.calories) + ' kcal' : (plan.protein != null ? fmtNum(plan.protein) + ' g protein' : '--');
      }
      if (pEl) pEl.textContent = plan.protein != null ? fmtNum(plan.protein) + ' g' : '--';
      if (cEl) cEl.textContent = plan.carbs != null ? fmtNum(plan.carbs) + ' g' : '--';
      if (fEl) fEl.textContent = plan.fat != null ? fmtNum(plan.fat) + ' g' : '--';

      if (extra) {
        const bits = [];
        if (plan.pace) bits.push(plan.pace);
        if (plan.timeline) bits.push(plan.timeline);
        extra.textContent = bits.join(' · ');
        extra.classList.toggle('hidden', bits.length === 0);
      }
    }

    function planLines() {
      const plan = api.plan || {};
      const lines = [
        'VitalDash Plan',
        api.title,
        'Goal: ' + goalModeLabel(api.goalMode),
      ];
      if (plan.calories != null) lines.push('Daily calories: ' + fmtNum(plan.calories) + ' kcal');
      if (plan.protein != null) lines.push('Protein: ' + fmtNum(plan.protein) + ' g');
      if (plan.carbs != null) lines.push('Carbs: ' + fmtNum(plan.carbs) + ' g');
      if (plan.fat != null) lines.push('Fat: ' + fmtNum(plan.fat) + ' g');
      if (plan.pace) lines.push('Pace: ' + plan.pace);
      if (plan.timeline) lines.push('Timeline: ' + plan.timeline);
      const path = plan.path || (api.calculator ? '/' + api.calculator + '-calculator' : '/');
      lines.push('https://vitaldash.io' + path);
      return lines;
    }

    function copyPlan() {
      if (!api.plan || !api.plan.ready) {
        setStatus('Enter your stats first.');
        return;
      }
      const text = planLines().join('\n');
      const done = function () {
        const btn = $('vd-plan-copy');
        if (btn) btn.textContent = 'Copied!';
        setStatus('Copied!');
        track('plan_copy');
        setTimeout(function () {
          if (btn) btn.textContent = 'Copy Plan';
          setStatus('');
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          fallbackCopy(text, done);
        });
      } else {
        fallbackCopy(text, done);
      }
    }

    function fallbackCopy(text, done) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }

    function drawPulse(ctx, x, y, size, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size / 24, size / 24);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 12);
      ctx.lineTo(18, 12);
      ctx.lineTo(15, 21);
      ctx.lineTo(9, 3);
      ctx.lineTo(6, 12);
      ctx.lineTo(2, 12);
      ctx.stroke();
      ctx.restore();
    }

    function roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }

    function renderPlanCanvas() {
      const canvas = $('vd-plan-canvas');
      if (!canvas) return null;
      const plan = api.plan || {};
      const dark = document.documentElement.classList.contains('dark');
      const W = 2400;
      const H = 1260;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const bg = dark ? '#020617' : '#f8fafc';
      const card = dark ? '#0f172a' : '#ffffff';
      const ink = dark ? '#f8fafc' : '#0f172a';
      const muted = dark ? '#94a3b8' : '#64748b';
      const brand = '#0ea5e9';
      const pill = dark ? '#1e293b' : '#f1f5f9';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      roundRect(ctx, 48, 48, W - 96, H - 96, 48);
      ctx.fillStyle = card;
      ctx.fill();

      roundRect(ctx, 96, 96, 88, 88, 22);
      ctx.fillStyle = brand;
      ctx.fill();
      drawPulse(ctx, 110, 110, 60, '#ffffff');

      ctx.fillStyle = ink;
      ctx.font = '700 52px Inter, system-ui, sans-serif';
      ctx.fillText('VitalDash', 208, 148);
      ctx.fillStyle = muted;
      ctx.font = '500 28px Inter, system-ui, sans-serif';
      ctx.fillText(api.title || 'Plan', 208, 188);

      const chip = goalModeLabel(api.goalMode);
      ctx.font = '700 28px Inter, system-ui, sans-serif';
      const chipW = ctx.measureText(chip).width + 48;
      roundRect(ctx, W - 96 - chipW, 112, chipW, 56, 28);
      ctx.fillStyle = dark ? '#0c4a6e' : '#e0f2fe';
      ctx.fill();
      ctx.fillStyle = dark ? '#7dd3fc' : '#0369a1';
      ctx.fillText(chip, W - 96 - chipW + 24, 150);

      const headline = plan.calories != null
        ? fmtNum(plan.calories)
        : (plan.protein != null ? fmtNum(plan.protein) : '--');
      const unit = plan.calories != null ? 'kcal / day' : 'g protein / day';
      ctx.fillStyle = muted;
      ctx.font = '600 28px Inter, system-ui, sans-serif';
      ctx.fillText(plan.calories != null ? 'DAILY CALORIE TARGET' : 'DAILY PROTEIN TARGET', 96, 280);
      ctx.fillStyle = ink;
      ctx.font = '800 140px Inter, system-ui, sans-serif';
      ctx.fillText(headline, 96, 420);
      ctx.fillStyle = brand;
      ctx.font = '600 40px Inter, system-ui, sans-serif';
      ctx.fillText(unit, 96, 480);

      const macros = [
        { label: 'Protein', value: plan.protein, color: '#0ea5e9' },
        { label: 'Carbs', value: plan.carbs, color: '#38bdf8' },
        { label: 'Fat', value: plan.fat, color: '#7dd3fc' },
      ];
      const hasMacros = macros.some(function (m) { return m.value != null; });
      if (hasMacros) {
        macros.forEach(function (m, i) {
          const x = 96 + i * 360;
          roundRect(ctx, x, 540, 330, 150, 28);
          ctx.fillStyle = pill;
          ctx.fill();
          ctx.fillStyle = m.color;
          ctx.fillRect(x, 540, 12, 150);
          ctx.fillStyle = muted;
          ctx.font = '600 26px Inter, system-ui, sans-serif';
          ctx.fillText(m.label.toUpperCase(), x + 36, 590);
          ctx.fillStyle = ink;
          ctx.font = '800 52px Inter, system-ui, sans-serif';
          ctx.fillText(m.value != null ? fmtNum(m.value) + ' g' : '--', x + 36, 655);
        });

        const total = (plan.protein || 0) * 4 + (plan.carbs || 0) * 4 + (plan.fat || 0) * 9;
        if (total > 0) {
          const barX = 96;
          const barY = 730;
          const barW = 2208;
          const barH = 28;
          roundRect(ctx, barX, barY, barW, barH, 14);
          ctx.fillStyle = pill;
          ctx.fill();
          let cursor = barX;
          const parts = [
            { v: (plan.protein || 0) * 4, c: '#0ea5e9' },
            { v: (plan.carbs || 0) * 4, c: '#38bdf8' },
            { v: (plan.fat || 0) * 9, c: '#7dd3fc' },
          ];
          parts.forEach(function (p) {
            const w = Math.max(0, (p.v / total) * barW);
            ctx.fillStyle = p.c;
            ctx.fillRect(cursor, barY, w, barH);
            cursor += w;
          });
        }
      }

      const metaY = hasMacros ? 830 : 560;
      ctx.fillStyle = muted;
      ctx.font = '500 30px Inter, system-ui, sans-serif';
      const meta = [];
      if (plan.pace) meta.push(plan.pace);
      if (plan.timeline) meta.push(plan.timeline);
      if (meta.length) ctx.fillText(meta.join('   ·   '), 96, metaY);

      ctx.fillStyle = muted;
      ctx.font = '600 28px Inter, system-ui, sans-serif';
      ctx.fillText('vitaldash.io', 96, H - 120);
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      ctx.fillText('Educational tool, not medical advice', 96, H - 80);

      return canvas;
    }

    function downloadPlan() {
      if (!api.plan || !api.plan.ready) {
        setStatus('Enter your stats first.');
        return;
      }
      const canvas = renderPlanCanvas();
      if (!canvas) {
        setStatus('Could not draw the plan card.');
        return;
      }
      const finish = function (blob) {
        if (!blob) {
          setStatus('Could not build the PNG.');
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'vitaldash-plan.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        setStatus('Downloaded vitaldash-plan.png');
        track('plan_download');
        setTimeout(function () { setStatus(''); }, 1800);
      };
      if (canvas.toBlob) canvas.toBlob(finish, 'image/png');
      else {
        const data = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = data;
        a.download = 'vitaldash-plan.png';
        a.click();
        track('plan_download');
      }
    }

    function setGoalMode(mode, fromUser) {
      if (mode !== 'cut' && mode !== 'maintain' && mode !== 'bulk') return;
      const changed = api.goalMode !== mode;
      api.goalMode = mode;
      paintToggle();
      if (fromUser && changed) track('goal_toggle');
      if (changed && typeof api.onGoalChange === 'function') api.onGoalChange(mode);
      else renderCard();
    }

    function bind(opts) {
      opts = opts || {};
      api.calculator = opts.calculator || api.calculator;
      api.title = opts.title || api.title;
      api.defaultGoal = opts.defaultGoal || api.defaultGoal;
      api.goalMode = opts.defaultGoal || api.goalMode;
      api.onGoalChange = opts.onGoalChange || null;
      api.bound = true;
      mountToggle();
      mountCard();
      paintToggle();
      renderCard();
    }

    function update(plan) {
      api.plan = plan || null;
      if (plan && plan.goalMode) api.goalMode = plan.goalMode;
      if (plan && plan.title) api.title = plan.title;
      paintToggle();
      renderCard();
    }

    function getGoalMode() { return api.goalMode; }

    function macrosFor(calories, weightKg, mode, diet) {
      if (typeof macroPlan !== 'function') return null;
      return macroPlan(calories, weightKg, macroGoalFromMode(mode), diet || 'balanced');
    }

    window.VitalDashPlan = {
      bind: bind,
      update: update,
      getGoalMode: getGoalMode,
      setGoalMode: setGoalMode,
      macrosFor: macrosFor,
      renderPlanCanvas: renderPlanCanvas,
    };

    mountToggle();
    mountCard();
  })();
  </script>
