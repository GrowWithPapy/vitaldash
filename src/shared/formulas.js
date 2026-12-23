  <script>
  // Shared formulas for all VitalDash calculators.
  // Pure functions: no DOM access, no side effects, no state.
  // Source citations live in /methodology.

  // ============= UNIT CONVERSIONS =============
  const cmToFtIn = (cm) => { const t = cm/2.54; return { ft: Math.floor(t/12), in: Math.round(t%12) }; };
  const ftInToCm = (ft, inch) => (ft*12 + inch) * 2.54;
  const kgToLb = (kg) => kg * 2.20462;
  const lbToKg = (lb) => lb / 2.20462;
  const cmToIn = (cm) => cm / 2.54;
  const inToCm = (inches) => inches * 2.54;

  // ============= PROTEIN INTAKE (ISSN 2017) =============
  // status: 'sedentary' | 'active' | 'strength'
  // goal: 'maintain' | 'cut'
  // Returns { low, target, high } in grams per day.
  function proteinIntakeRange(weightKg, status, goal, age) {
    if (weightKg <= 0) return null;

    let lowMul, highMul;
    if (status === 'sedentary') { lowMul = 0.8; highMul = 1.0; }
    else if (status === 'active') { lowMul = 1.2; highMul = 1.6; }
    else if (status === 'strength' && goal !== 'cut') { lowMul = 1.6; highMul = 2.2; }
    else if (status === 'strength' && goal === 'cut') { lowMul = 2.0; highMul = 2.6; }
    else { lowMul = 1.2; highMul = 1.6; }

    // Older adults benefit from extra protein due to anabolic resistance.
    if (age >= 50) { lowMul += 0.2; highMul += 0.2; }

    const low = weightKg * lowMul;
    const high = weightKg * highMul;
    const target = (low + high) / 2;
    return { low, target, high };
  }

  function proteinPerMeal(totalGrams, mealsPerDay) {
    if (mealsPerDay <= 0) return 0;
    return totalGrams / mealsPerDay;
  }

  // Grams of protein per common cooked serving.
  const PROTEIN_PER_SERVING = {
    chicken_breast_100g: 31,
    whey_scoop_30g: 24,
    greek_yogurt_170g: 17,
    eggs_whole: 6,
    ground_beef_100g: 26,
    salmon_100g: 25,
    tofu_100g: 15,
    cottage_cheese_100g: 11,
    lentils_cooked_100g: 9,
    black_beans_100g: 9,
  };

  function proteinFoodEquivalents(targetGrams) {
    return [
      { food: 'Chicken breast (100g)', servings: targetGrams / PROTEIN_PER_SERVING.chicken_breast_100g, perGrams: PROTEIN_PER_SERVING.chicken_breast_100g },
      { food: 'Whey scoops (30g)', servings: targetGrams / PROTEIN_PER_SERVING.whey_scoop_30g, perGrams: PROTEIN_PER_SERVING.whey_scoop_30g },
      { food: 'Greek yogurt (170g)', servings: targetGrams / PROTEIN_PER_SERVING.greek_yogurt_170g, perGrams: PROTEIN_PER_SERVING.greek_yogurt_170g },
      { food: 'Whole eggs (large)', servings: targetGrams / PROTEIN_PER_SERVING.eggs_whole, perGrams: PROTEIN_PER_SERVING.eggs_whole },
    ];
  }

  // ============= WATER INTAKE =============
  // Institute of Medicine 2005 / National Academies dietary reference intakes.
  // Returns drinks-from-cup-or-bottle target and derived total (food adds ~20%).
  function waterIntakeRecommendation(weightKg, activityHours, climate, lifeStage, altitude) {
    if (weightKg <= 0) return null;
    const baseDrinksMl = weightKg * 30;
    const exerciseMl = (activityHours || 0) * 600;
    const climateMl = climate === 'hot' ? 500 : 0;
    const lifeStageMl = lifeStage === 'pregnant' ? 300 : lifeStage === 'breastfeeding' ? 700 : 0;
    const altitudeMl = altitude === 'high' ? 500 : 0;
    const drinksMl = baseDrinksMl + exerciseMl + climateMl + lifeStageMl + altitudeMl;
    const totalMl = drinksMl / 0.8;
    return {
      totalLiters: totalMl / 1000,
      drinksLiters: drinksMl / 1000,
      breakdown: {
        base: baseDrinksMl,
        exercise: exerciseMl,
        climate: climateMl,
        lifeStage: lifeStageMl,
        altitude: altitudeMl,
      },
    };
  }

  function waterInPracticalUnits(liters) {
    return {
      liters: liters,
      milliliters: liters * 1000,
      fluidOunces: liters * 33.814,
      cups: liters * 4.227,
      bottles_500ml: liters / 0.5,
      bottles_750ml: liters / 0.75,
      glasses_250ml: liters / 0.25,
    };
  }

  // ============= CALORIE DEFICIT =============
  // 7700 kcal per kg of body fat (refined from Wishnofsky 1958).
  function deficitFromTimeline(targetLossKg, timelineWeeks) {
    if (timelineWeeks <= 0 || targetLossKg <= 0) return null;
    return (targetLossKg * 7700) / (timelineWeeks * 7);
  }

  function timelineFromDeficit(targetLossKg, dailyDeficit) {
    if (dailyDeficit <= 0 || targetLossKg <= 0) return null;
    return (targetLossKg * 7700) / (dailyDeficit * 7);
  }

  // Categorize deficit aggressiveness based on percent of TDEE (ISSN, ACSM guidelines).
  function deficitSafetyLevel(dailyDeficit, tdee) {
    if (dailyDeficit <= 0) return { level: 'none', label: 'None', color: 'slate', note: 'No deficit set.' };
    const pct = (dailyDeficit / tdee) * 100;
    if (pct < 10) return { level: 'mild', label: 'Mild', color: 'emerald', note: 'Sustainable but slow. Best for body recomposition or last few pounds.' };
    if (pct < 20) return { level: 'moderate', label: 'Moderate', color: 'emerald', note: 'Standard fat loss rate. Safe for most adults.' };
    if (pct < 25) return { level: 'aggressive', label: 'Aggressive', color: 'amber', note: 'Faster results but harder to sustain. Watch for muscle loss and energy dips.' };
    return { level: 'dangerous', label: 'Too aggressive', color: 'red', note: 'Above 25% of TDEE risks muscle loss, hormonal disruption, and rebound. Consult a doctor.' };
  }

  function dietExerciseSplit(totalDeficit, exerciseShare) {
    return {
      fromDiet: totalDeficit * (1 - exerciseShare),
      fromExercise: totalDeficit * exerciseShare,
    };
  }

  // ============= NAVY BODY FAT (Hodgdon-Beckett 1984) =============
  // All measurements in inches. Returns null on invalid input.
  function navyBodyFatMale(waistIn, neckIn, heightIn) {
    if (waistIn <= neckIn) return null;
    return 86.010 * Math.log10(waistIn - neckIn) - 70.041 * Math.log10(heightIn) + 36.76;
  }

  function navyBodyFatFemale(waistIn, hipIn, neckIn, heightIn) {
    if ((waistIn + hipIn) <= neckIn) return null;
    return 163.205 * Math.log10(waistIn + hipIn - neckIn) - 97.684 * Math.log10(heightIn) - 78.387;
  }

  // ============= BMI =============
  function calcBMI(kg, cm) { const m = cm / 100; return kg / (m * m); }

  function bmiCategory(bmi) {
    if (bmi < 18.5) return { label:'Underweight', color:'blue',    note:'Below the healthy range. Consider a balanced caloric surplus and strength training.' };
    if (bmi < 25)   return { label:'Normal',      color:'emerald', note:"You're in the healthy range. Maintain your current habits." };
    if (bmi < 30)   return { label:'Overweight',  color:'amber',   note:'Slightly above the healthy range. A modest calorie deficit can help.' };
    return            { label:'Obese',       color:'red',     note:'Significantly above the healthy range. Consult a doctor for personalised guidance.' };
  }

  // ============= BMR / TDEE (Mifflin-St Jeor 1990) =============
  function calcBMR(kg, cm, age, gender) {
    const base = 10 * kg + 6.25 * cm - 5 * age;
    if (gender === 'male')   return base + 5;
    if (gender === 'female') return base - 161;
    return base + (5 - 161) / 2;
  }
  function calcTDEE(bmr, activity) { return bmr * activity; }

  // Katch-McArdle (1996): uses lean body mass. Prefer when body fat % is known.
  // Source: McArdle WD, Katch FI, Katch VL. Exercise Physiology, 4th ed. 1996.
  function calcBMRKatchMcArdle(weightKg, bodyFatPct) {
    if (weightKg <= 0 || bodyFatPct <= 0 || bodyFatPct >= 70) return null;
    const leanKg = weightKg * (1 - bodyFatPct / 100);
    return 370 + 21.6 * leanKg;
  }

  const ACTIVITY_MULTIPLIERS = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    athlete: 1.9,
  };

  function activityMultiplier(level) {
    return ACTIVITY_MULTIPLIERS[level] || ACTIVITY_MULTIPLIERS.moderate;
  }

  // Cutting / maintenance / lean bulk targets used across TDEE and maintenance pages.
  function calorieGoalTargets(tdee) {
    if (!tdee || tdee <= 0) return null;
    return {
      cut: Math.round(tdee - 500),
      maintain: Math.round(tdee),
      bulk: Math.round(tdee + 300),
    };
  }

  function macroGoalFromMode(mode) {
    if (mode === 'cut') return 'lose';
    if (mode === 'bulk') return 'build';
    return 'maintain';
  }

  // cutCalories lets a page keep a custom deficit pace instead of the default 500 kcal gap.
  function calorieTargetForGoal(tdee, mode, cutCalories) {
    if (!tdee || tdee <= 0) return null;
    if (mode === 'cut') {
      const cut = cutCalories != null && cutCalories > 0 ? cutCalories : tdee - 500;
      return Math.round(cut);
    }
    if (mode === 'bulk') return Math.round(tdee + 300);
    return Math.round(tdee);
  }

  function goalModeLabel(mode) {
    if (mode === 'cut') return 'Cut';
    if (mode === 'bulk') return 'Lean bulk';
    return 'Maintain';
  }

  // Safe weekly-scale buffer around maintenance: +/- 100 kcal/day.
  function maintenanceCalorieRange(tdee) {
    if (!tdee || tdee <= 0) return null;
    const target = Math.round(tdee);
    return { low: target - 100, target: target, high: target + 100 };
  }

  // Diet-style splits. Goal keys: lose | maintain | build.
  function macroDietSplit(goal, diet) {
    const tables = {
      balanced: {
        lose: { p: 0.35, c: 0.40, f: 0.25 },
        maintain: { p: 0.30, c: 0.40, f: 0.30 },
        build: { p: 0.30, c: 0.45, f: 0.25 },
      },
      'high-protein': {
        lose: { p: 0.40, c: 0.30, f: 0.30 },
        maintain: { p: 0.35, c: 0.40, f: 0.25 },
        build: { p: 0.35, c: 0.40, f: 0.25 },
      },
      'low-carb': {
        lose: { p: 0.40, c: 0.20, f: 0.40 },
        maintain: { p: 0.35, c: 0.25, f: 0.40 },
        build: { p: 0.30, c: 0.30, f: 0.40 },
      },
      athletic: {
        lose: { p: 0.30, c: 0.50, f: 0.20 },
        maintain: { p: 0.25, c: 0.55, f: 0.20 },
        build: { p: 0.25, c: 0.55, f: 0.20 },
      },
    };
    const byDiet = tables[diet] || tables.balanced;
    return byDiet[goal] || byDiet.maintain;
  }

  function proteinFloorGrams(weightKg, goal, diet) {
    let gPerKg = goal === 'lose' ? 2.0 : 1.6;
    if (diet === 'high-protein') gPerKg += 0.2;
    if (diet === 'athletic') gPerKg = Math.max(gPerKg, goal === 'lose' ? 2.0 : 1.8);
    return gPerKg * weightKg;
  }

  // Returns grams, kcal, and percent for protein, carbs, and fat.
  function macroPlan(targetKcal, weightKg, goal, diet) {
    if (!targetKcal || targetKcal <= 0 || !weightKg || weightKg <= 0) return null;
    const split = macroDietSplit(goal, diet);
    let pPct = split.p, cPct = split.c, fPct = split.f;
    let pGrams = (targetKcal * pPct) / 4;
    const floor = proteinFloorGrams(weightKg, goal, diet);
    if (pGrams < floor) {
      pGrams = floor;
      const newPctP = (pGrams * 4) / targetKcal;
      if (newPctP >= 0.7) {
        pPct = 0.7;
        pGrams = (targetKcal * pPct) / 4;
        cPct = 0.15;
        fPct = 0.15;
      } else {
        const remaining = 1 - newPctP;
        const cfTotal = cPct + fPct;
        cPct = (cPct / cfTotal) * remaining;
        fPct = (fPct / cfTotal) * remaining;
        pPct = newPctP;
      }
    }
    const proteinG = Math.round(pGrams);
    const carbsG = Math.round((targetKcal * cPct) / 4);
    const fatG = Math.round((targetKcal * fPct) / 9);
    return {
      protein: { g: proteinG, kcal: proteinG * 4, pct: Math.round(pPct * 100) },
      carbs: { g: carbsG, kcal: carbsG * 4, pct: Math.round(cPct * 100) },
      fat: { g: fatG, kcal: fatG * 9, pct: Math.round(fPct * 100) },
    };
  }

  // ============= BODY FAT (Deurenberg 1991) =============
  function estimateBodyFat(bmi, age, gender) {
    if (gender === 'other') {
      const m = 1.20 * bmi + 0.23 * age - 10.8 - 5.4;
      const f = 1.20 * bmi + 0.23 * age - 5.4;
      return (m + f) / 2;
    }
    const sex = gender === 'male' ? 1 : 0;
    return 1.20 * bmi + 0.23 * age - 10.8 * sex - 5.4;
  }

  function bodyFatCategory(bf, gender) {
    const ranges = gender === 'female'
      ? [{max:14,label:'Essential'},{max:21,label:'Athletic'},{max:25,label:'Fit'},{max:32,label:'Average'},{max:100,label:'High'}]
      : [{max:6, label:'Essential'},{max:14,label:'Athletic'},{max:18,label:'Fit'},{max:25,label:'Average'},{max:100,label:'High'}];
    return ranges.find(r => bf <= r.max).label;
  }

  // ============= IDEAL WEIGHT (WHO BMI 18.5 to 24.9) =============
  function idealWeightRange(cm) { const m = cm / 100; return { min: 18.5*m*m, max: 24.9*m*m }; }

  // ============= CALORIE TARGET =============
  function calcTarget(tdee, goal) {
    if (goal === 'lose')  return { value:tdee-500, label:'to lose ~0.45 kg / 1 lb per week', detail:'500 kcal deficit. Sustainable rate of fat loss.' };
    if (goal === 'build') return { value:tdee+300, label:'to build lean muscle',           detail:'300 kcal surplus. Lean bulk minimises fat gain.' };
    return                  { value:tdee,            label:'to maintain weight',              detail:'Maintenance level, same as TDEE.' };
  }

  // ============= MACROS (ISSN 2017 protein floor 1.6 g/kg) =============
  function macroSplit(goal) {
    if (goal === 'lose')  return { p:0.40, c:0.35, f:0.25 };
    if (goal === 'build') return { p:0.30, c:0.45, f:0.25 };
    return                  { p:0.30, c:0.40, f:0.30 };
  }

  function macroGrams(targetKcal, split, weightKg) {
    let pPct = split.p, cPct = split.c, fPct = split.f;
    let pGrams = (targetKcal * pPct) / 4;
    const proteinFloor = 1.6 * weightKg;
    if (pGrams < proteinFloor) {
      pGrams = proteinFloor;
      const newPctP = (pGrams * 4) / targetKcal;
      const remaining = 1 - newPctP;
      const cfTotal = cPct + fPct;
      cPct = (cPct / cfTotal) * remaining;
      fPct = (fPct / cfTotal) * remaining;
      pPct = newPctP;
    }
    return {
      protein: { g: Math.round(pGrams),                  pct: Math.round(pPct * 100) },
      carbs:   { g: Math.round((targetKcal * cPct) / 4), pct: Math.round(cPct * 100) },
      fat:     { g: Math.round((targetKcal * fPct) / 9), pct: Math.round(fPct * 100) },
    };
  }

  // ============= GOAL PROJECTION (7,700 kcal per kg) =============
  function projectGoal(currentKg, goalKg, tdee, target) {
    if (!goalKg || goalKg === currentKg) return null;
    const dailyDelta = target - tdee;
    if (dailyDelta === 0) return null;
    const weeklyKg = (dailyDelta * 7) / 7700;
    const totalKg = goalKg - currentKg;
    if (Math.sign(weeklyKg) !== Math.sign(totalKg)) return { possible: false };
    const weeks = Math.abs(totalKg / weeklyKg);
    const date = new Date();
    date.setDate(date.getDate() + Math.round(weeks * 7));
    return { possible: true, weeklyKg, weeks, date, totalKg };
  }

  // ============= NHANES PERCENTILES =============
  // CDC NHANES 2015-2018 reference data (Vital Health Stat 3(46), 2021)
  // Source: https://www.cdc.gov/nchs/data/series/sr_03/sr03-046-508.pdf
  const NHANES_2015_2018 = {
    // BMI percentiles for adult males by age band (Table 15, all race/Hispanic groups)
    bmi_male: {
      '20-39': { p5: 20.4, p25: 24.7, p50: 27.7, p75: 32.0, p90: 36.9, p95: 40.4 },
      '40-59': { p5: 21.7, p25: 26.0, p50: 29.4, p75: 33.4, p90: 38.0, p95: 41.0 },
      '60+':   { p5: 21.5, p25: 25.4, p50: 28.7, p75: 32.0, p90: 36.1, p95: 39.0 }
    },
    bmi_female: {
      '20-39': { p5: 19.5, p25: 23.6, p50: 27.6, p75: 33.7, p90: 39.7, p95: 44.7 },
      '40-59': { p5: 20.8, p25: 25.4, p50: 30.0, p75: 35.7, p90: 41.4, p95: 45.4 },
      '60+':   { p5: 20.4, p25: 25.0, p50: 29.0, p75: 33.4, p90: 37.7, p95: 41.4 }
    },
    // Weight in kg, all races (Tables 3 and 5)
    weight_male: {
      '20-39': { p5: 61.7, p25: 73.5, p50: 85.5, p75: 101.4, p90: 119.9, p95: 133.6 },
      '40-59': { p5: 64.8, p25: 78.3, p50: 90.1, p75: 103.0, p90: 121.7, p95: 132.0 },
      '60+':   { p5: 61.4, p25: 73.5, p50: 87.5, p75: 100.4, p90: 113.8, p95: 124.4 }
    },
    weight_female: {
      '20-39': { p5: 49.4, p25: 60.9, p50: 71.4, p75: 88.9, p90: 109.0, p95: 122.9 },
      '40-59': { p5: 51.2, p25: 64.2, p50: 74.9, p75: 91.1, p90: 108.5, p95: 122.4 },
      '60+':   { p5: 49.4, p25: 60.4, p50: 72.5, p75: 85.0, p90: 99.4, p95: 110.1 }
    }
  };

  function nhanesPercentile(value, table) {
    const points = [
      [table.p5, 5], [table.p25, 25], [table.p50, 50],
      [table.p75, 75], [table.p90, 90], [table.p95, 95]
    ];
    if (value <= points[0][0]) return Math.max(1, Math.round((value / points[0][0]) * 5));
    if (value >= points[points.length - 1][0]) return Math.min(99, 95 + Math.round(((value - points[points.length-1][0]) / points[points.length-1][0]) * 4));
    for (let i = 0; i < points.length - 1; i++) {
      const [v1, p1] = points[i];
      const [v2, p2] = points[i + 1];
      if (value >= v1 && value <= v2) {
        return Math.round(p1 + ((value - v1) / (v2 - v1)) * (p2 - p1));
      }
    }
    return 50;
  }

  function ageBand(age) {
    if (age < 40) return '20-39';
    if (age < 60) return '40-59';
    return '60+';
  }

  function bmiPercentile(bmi, age, gender) {
    if (gender === 'other' || age < 20) return null;
    const table = gender === 'male' ? NHANES_2015_2018.bmi_male : NHANES_2015_2018.bmi_female;
    return nhanesPercentile(bmi, table[ageBand(age)]);
  }

  function weightPercentile(weightKg, age, gender) {
    if (gender === 'other' || age < 20) return null;
    const table = gender === 'male' ? NHANES_2015_2018.weight_male : NHANES_2015_2018.weight_female;
    return nhanesPercentile(weightKg, table[ageBand(age)]);
  }

  // ============= WEIGHT LOSS TIMELINE =============
  // 7700 kcal per kg of body fat (refined from Wishnofsky 1958). 1 lb ≈ 3492.7 kcal.
  const KCAL_PER_KG = 7700;
  const KCAL_PER_LB = 7700 / 2.20462;

  function weightLossPercent(currentKg, goalKg) {
    if (currentKg <= 0 || goalKg <= 0 || goalKg >= currentKg) return null;
    return ((currentKg - goalKg) / currentKg) * 100;
  }

  function dailyDeficitFromWeeklyPaceLb(weeklyLb) {
    if (!weeklyLb || weeklyLb <= 0) return null;
    return (weeklyLb * KCAL_PER_LB) / 7;
  }

  function weeksToGoalFromPace(lossKg, weeklyKg) {
    if (lossKg <= 0 || weeklyKg <= 0) return null;
    return lossKg / weeklyKg;
  }

  function addDays(fromDate, days) {
    const d = new Date(fromDate.getTime());
    d.setDate(d.getDate() + Math.round(days));
    return d;
  }

  // Clinical floors used as a planning warning, not a prescription.
  function calorieSafetyFloor(gender) {
    if (gender === 'female') return 1200;
    if (gender === 'male') return 1500;
    return 1350;
  }

  function weightAtWeek(currentKg, weeklyKg, week, goalKg) {
    const next = currentKg - weeklyKg * week;
    return Math.max(goalKg, next);
  }

  // ============= ONE REP MAX =============
  // Epley 1985, Brzycki 1993, Lombardi 1989. Reps clamped to 1-15.
  function oneRepMaxEpley(weight, reps) {
    if (weight <= 0 || reps < 1) return null;
    if (reps === 1) return weight;
    return weight * (1 + reps / 30);
  }

  function oneRepMaxBrzycki(weight, reps) {
    if (weight <= 0 || reps < 1 || reps >= 37) return null;
    if (reps === 1) return weight;
    return weight * (36 / (37 - reps));
  }

  function oneRepMaxLombardi(weight, reps) {
    if (weight <= 0 || reps < 1) return null;
    if (reps === 1) return weight;
    return weight * Math.pow(reps, 0.10);
  }

  function oneRepMaxAll(weight, reps) {
    const epley = oneRepMaxEpley(weight, reps);
    const brzycki = oneRepMaxBrzycki(weight, reps);
    const lombardi = oneRepMaxLombardi(weight, reps);
    if (!epley) return null;
    return { epley: epley, brzycki: brzycki, lombardi: lombardi, primary: epley };
  }

  // Inverse Epley: reps ≈ 30 × (1RM / load − 1). Caps at 30 for table display.
  function repsFromPercentOfMax(percent) {
    if (percent <= 0) return null;
    if (percent >= 100) return 1;
    const reps = 30 * (100 / percent - 1);
    return Math.max(1, Math.min(30, Math.round(reps)));
  }

  function trainingZoneFromPercent(percent) {
    if (percent >= 85) return 'Strength';
    if (percent >= 65) return 'Hypertrophy';
    return 'Endurance';
  }

  function trainingPercentageTable(oneRm) {
    if (!oneRm || oneRm <= 0) return [];
    const rows = [];
    for (let pct = 100; pct >= 50; pct -= 5) {
      rows.push({
        percent: pct,
        weight: oneRm * (pct / 100),
        reps: repsFromPercentOfMax(pct),
        zone: trainingZoneFromPercent(pct),
      });
    }
    return rows;
  }

  // ============= IDEAL BODY WEIGHT =============
  // Height in inches. Formulas are defined for adults 5 ft and taller.
  function idealBodyWeightFormulas(heightIn, gender) {
    if (!heightIn || heightIn < 48) return null;
    const over = Math.max(0, heightIn - 60);
    const male = gender === 'male' || gender === 'other';
    const female = gender === 'female' || gender === 'other';
    const pack = function (m, f) {
      if (gender === 'male') return m;
      if (gender === 'female') return f;
      return (m + f) / 2;
    };
    return {
      devine: pack(50 + 2.3 * over, 45.5 + 2.3 * over),
      robinson: pack(52 + 1.9 * over, 49 + 1.7 * over),
      miller: pack(56.2 + 1.41 * over, 53.1 + 1.36 * over),
      hamwi: pack(48 + 2.7 * over, 45.5 + 2.2 * over),
    };
  }

  function idealBodyWeightRangeKg(heightIn, gender) {
    const f = idealBodyWeightFormulas(heightIn, gender);
    if (!f) return null;
    const vals = [f.devine, f.robinson, f.miller, f.hamwi];
    return {
      formulasKg: {
        devine: f.devine,
        robinson: f.robinson,
        miller: f.miller,
        hamwi: f.hamwi,
      },
      minKg: Math.min.apply(null, vals),
      maxKg: Math.max.apply(null, vals),
      meanKg: vals.reduce(function (a, b) { return a + b; }, 0) / vals.length,
    };
  }

  // Compact adult BMI chart: weight (kg) that lands on each BMI at a given height.
  function bmiChartRows(heightCm) {
    if (!heightCm || heightCm <= 0) return [];
    const m = heightCm / 100;
    const marks = [18.5, 25, 30, 35, 40];
    return marks.map(function (bmi) {
      return { bmi: bmi, weightKg: bmi * m * m };
    });
  }

  // ============= CALORIES BURNED (MET) =============
  // kcal/min = MET × 3.5 × kg / 200. Compendium of Physical Activities.
  const ACTIVITY_METS = {
    'walk-casual': { met: 3.0, label: 'Walking, casual (2.5 mph)' },
    'walk-brisk': { met: 4.3, label: 'Walking, brisk (3.5 mph)' },
    'walk-incline': { met: 6.0, label: 'Walking, incline' },
    'run-5': { met: 8.3, label: 'Running, 5 mph' },
    'run-6': { met: 9.8, label: 'Running, 6 mph' },
    'run-75': { met: 12.8, label: 'Running, 7.5 mph' },
    cycling: { met: 7.5, label: 'Cycling, moderate' },
    swimming: { met: 8.3, label: 'Swimming, moderate' },
    weights: { met: 6.0, label: 'Weightlifting, vigorous' },
    hiit: { met: 8.0, label: 'HIIT' },
    'jump-rope': { met: 11.8, label: 'Jump rope, moderate' },
  };

  function caloriesFromMet(met, weightKg, minutes) {
    if (!met || met <= 0 || !weightKg || weightKg <= 0 || !minutes || minutes <= 0) return null;
    const kcalPerMin = (met * 3.5 * weightKg) / 200;
    return {
      kcal: kcalPerMin * minutes,
      kcalPerMin: kcalPerMin,
      hours: minutes / 60,
    };
  }

  // ACSM walking stride ≈ 0.414 × height. Cadence default 100 steps/min.
  function stepsToDistance(steps, heightCm, strideFactor) {
    if (!steps || steps <= 0 || !heightCm || heightCm <= 0) return null;
    const factor = strideFactor || 0.414;
    const strideM = (heightCm / 100) * factor;
    const meters = steps * strideM;
    return {
      strideM: strideM,
      meters: meters,
      km: meters / 1000,
      miles: meters / 1609.344,
    };
  }

  function caloriesFromSteps(steps, heightCm, weightKg, gender) {
    const dist = stepsToDistance(steps, heightCm);
    if (!dist || !weightKg || weightKg <= 0) return null;
    const cadence = 100;
    const minutes = steps / cadence;
    const walkMet = gender === 'female' ? 3.3 : 3.5;
    const burned = caloriesFromMet(walkMet, weightKg, minutes);
    return {
      distance: dist,
      minutes: minutes,
      kcal: burned ? burned.kcal : 0,
      kcalPerMin: burned ? burned.kcalPerMin : 0,
      met: walkMet,
    };
  }

  // ============= SLEEP CYCLES =============
  // Planning model: ~90 min cycles plus a fall-asleep buffer. Not a lab sleep study.
  const SLEEP_CYCLE_MINUTES = 90;
  const SLEEP_CYCLE_OPTIONS = [6, 5, 4, 3];

  function parseClockToMinutes(hhmm) {
    if (!hhmm || typeof hhmm !== 'string') return null;
    const parts = hhmm.split(':');
    if (parts.length < 2) return null;
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  function minutesToClock(totalMinutes) {
    const day = 24 * 60;
    let m = Math.round(totalMinutes) % day;
    if (m < 0) m += day;
    const h = Math.floor(m / 60);
    const min = m % 60;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return {
      hours24: h,
      minutes: min,
      label: h12 + ':' + String(min).padStart(2, '0') + ' ' + ampm,
      hhmm: String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0'),
    };
  }

  function sleepDurationMinutes(cycles) {
    return cycles * SLEEP_CYCLE_MINUTES;
  }

  // mode: 'wake' (want to wake at clock), 'bed' (plan to go to bed at clock), 'now' (sleep now)
  function sleepCyclePlan(mode, clockMinutes, fallAsleepMin, nowMinutes) {
    const latency = Math.max(0, fallAsleepMin == null ? 15 : fallAsleepMin);
    const options = [];
    SLEEP_CYCLE_OPTIONS.forEach(function (cycles) {
      const sleepMin = sleepDurationMinutes(cycles);
      let bedtime;
      let wake;
      if (mode === 'wake') {
        if (clockMinutes == null) return;
        wake = clockMinutes;
        bedtime = clockMinutes - sleepMin - latency;
      } else if (mode === 'bed') {
        if (clockMinutes == null) return;
        bedtime = clockMinutes;
        wake = clockMinutes + latency + sleepMin;
      } else {
        const start = nowMinutes == null ? 0 : nowMinutes;
        bedtime = start;
        wake = start + latency + sleepMin;
      }
      options.push({
        cycles: cycles,
        hours: sleepMin / 60,
        recommended: cycles === 5,
        bedtime: minutesToClock(bedtime),
        wake: minutesToClock(wake),
        sleepMinutes: sleepMin,
        fallAsleepMin: latency,
      });
    });
    return options;
  }

  // ============= RUNNING PACE =============
  const KM_PER_MILE = 1.609344;
  const RACE_DISTANCES_KM = {
    '5k': 5,
    '10k': 10,
    half: 21.0975,
    marathon: 42.195,
    mile: KM_PER_MILE,
  };

  function paceSecondsPerKm(distanceKm, timeSeconds) {
    if (!distanceKm || distanceKm <= 0 || !timeSeconds || timeSeconds <= 0) return null;
    return timeSeconds / distanceKm;
  }

  function finishTimeSeconds(distanceKm, paceSecPerKm) {
    if (!distanceKm || distanceKm <= 0 || !paceSecPerKm || paceSecPerKm <= 0) return null;
    return distanceKm * paceSecPerKm;
  }

  function distanceKmFromPace(timeSeconds, paceSecPerKm) {
    if (!timeSeconds || timeSeconds <= 0 || !paceSecPerKm || paceSecPerKm <= 0) return null;
    return timeSeconds / paceSecPerKm;
  }

  function formatPace(secondsPerUnit) {
    if (!secondsPerUnit || secondsPerUnit <= 0 || !isFinite(secondsPerUnit)) return '--';
    const total = Math.round(secondsPerUnit);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  function formatDuration(totalSeconds) {
    if (totalSeconds == null || totalSeconds < 0 || !isFinite(totalSeconds)) return '--';
    const t = Math.round(totalSeconds);
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    return m + ':' + String(s).padStart(2, '0');
  }

  function speedFromPace(secondsPerKm) {
    if (!secondsPerKm || secondsPerKm <= 0) return null;
    const kmh = 3600 / secondsPerKm;
    return { kmh: kmh, mph: kmh / KM_PER_MILE };
  }

  function raceSplitTable(distanceKm, paceSecPerKm, unit) {
    if (!distanceKm || distanceKm <= 0 || !paceSecPerKm || paceSecPerKm <= 0) return [];
    const splitKm = unit === 'mi' ? KM_PER_MILE : 1;
    const rows = [];
    let covered = 0;
    let n = 1;
    while (covered + splitKm < distanceKm - 0.0001) {
      covered += splitKm;
      rows.push({
        label: unit === 'mi' ? n + ' mi' : n + ' km',
        splitSeconds: splitKm * paceSecPerKm,
        elapsedSeconds: covered * paceSecPerKm,
        distanceKm: covered,
      });
      n += 1;
    }
    rows.push({
      label: 'Finish',
      splitSeconds: (distanceKm - covered) * paceSecPerKm,
      elapsedSeconds: distanceKm * paceSecPerKm,
      distanceKm: distanceKm,
    });
    return rows;
  }

  // ============= FFMI (VanItallie 1990, Kouri 1995) =============
  // Normalized FFMI uses 6.1 x (1.80 - height m), the regression coefficient in Kouri 1995.
  function leanAndFatMass(weightKg, bodyFatPct) {
    if (!weightKg || weightKg <= 0 || bodyFatPct == null || bodyFatPct < 0 || bodyFatPct >= 70) return null;
    const fatKg = weightKg * (bodyFatPct / 100);
    const leanKg = weightKg - fatKg;
    return { leanKg: leanKg, fatKg: fatKg };
  }

  function calcFFMI(leanKg, heightCm) {
    if (!leanKg || leanKg <= 0 || !heightCm || heightCm <= 0) return null;
    const m = heightCm / 100;
    return leanKg / (m * m);
  }

  function normalizedFFMI(ffmi, heightCm) {
    if (ffmi == null || !heightCm || heightCm <= 0) return null;
    return ffmi + 6.1 * (1.8 - heightCm / 100);
  }

  function ffmiCategory(normFfmi, gender) {
    if (normFfmi == null) return null;
    if (gender === 'female') {
      if (normFfmi < 14) return { label: 'Below average', note: 'Typical for untrained women. Strength training and protein can raise lean mass.' };
      if (normFfmi < 16) return { label: 'Average', note: 'Around the middle of recreational female lifters.' };
      if (normFfmi < 18) return { label: 'Above average', note: 'Noticeable muscle for height. Common after consistent training.' };
      if (normFfmi < 20) return { label: 'Excellent', note: 'High lean mass for a drug-free female athlete.' };
      if (normFfmi < 22) return { label: 'Superior', note: 'Near the top of published natural female ranges.' };
      return { label: 'Above typical natural range', note: 'Very high for women. Body-fat error can inflate FFMI. Treat 22 as a rough ceiling, not a diagnosis.' };
    }
    if (normFfmi < 18) return { label: 'Below average', note: 'Common in untrained men. Progressive lifting is the usual next step.' };
    if (normFfmi < 20) return { label: 'Average', note: 'Typical recreational range for adult men.' };
    if (normFfmi < 22) return { label: 'Above average', note: 'Visible muscular development for height.' };
    if (normFfmi < 23) return { label: 'Excellent', note: 'Well-trained, still inside ordinary natural ranges.' };
    if (normFfmi < 25) return { label: 'Superior', note: 'Approaching the Kouri 1995 natural-athlete cluster near 25.' };
    if (normFfmi < 26) return { label: 'Natural limit ~25', note: 'Kouri 1995 found drug-free male athletes topped out near normalized FFMI 25. The authors called that preliminary.' };
    return { label: 'Above natural limit ~25', note: 'Kouri 1995 used FFMI above 25 as a screening flag, not proof of steroid use. Measurement error in body fat can push the number up.' };
  }

  // ============= VO2 MAX =============
  // Cooper 1968: VO2 = (meters in 12 min - 504.9) / 44.73
  function vo2Cooper12Min(distanceMeters) {
    if (!distanceMeters || distanceMeters <= 504.9) return null;
    return (distanceMeters - 504.9) / 44.73;
  }

  // Rockport / Kline 1987 relative equation. sex: 1 male, 0 female.
  function vo2RockportWalk(weightLb, age, gender, timeMin, heartRate) {
    if (!weightLb || weightLb <= 0 || !age || age <= 0 || !timeMin || timeMin <= 0 || !heartRate || heartRate <= 0) return null;
    const sex = gender === 'male' ? 1 : gender === 'female' ? 0 : 0.5;
    return 132.853 - 0.0769 * weightLb - 0.3877 * age + 6.315 * sex - 3.2649 * timeMin - 0.1565 * heartRate;
  }

  // Uth-Sorensen-Overgaard-Pedersen 2004. Women follow-up used ~14.5.
  function estimatedMaxHrTanaka(age) {
    if (!age || age <= 0) return null;
    return 208 - 0.7 * age;
  }

  function vo2UthRatio(hrMax, hrRest, gender) {
    if (!hrMax || hrMax <= 0 || !hrRest || hrRest <= 0 || hrMax <= hrRest) return null;
    const k = gender === 'female' ? 14.5 : gender === 'male' ? 15.3 : 14.9;
    return k * (hrMax / hrRest);
  }

  // ACSM Guidelines 12th ed. / FRIEND 2022 treadmill bands, ml/kg/min.
  // Cut points: Poor <40th, Fair 40-59, Average 60-79, Good 80-89, Excellent 90-94, Superior 95+.
  const VO2_BANDS = {
    male: {
      '20-29': [43.6, 49.0, 54.5, 58.6, 63.5],
      '30-39': [37.0, 43.4, 50.0, 55.5, 58.8],
      '40-49': [32.4, 37.9, 45.2, 50.8, 54.6],
      '50-59': [26.9, 31.8, 38.3, 43.4, 47.6],
      '60-69': [22.8, 26.5, 32.0, 37.1, 40.6],
      '70+': [19.1, 22.2, 25.9, 29.4, 34.0],
    },
    female: {
      '20-29': [34.0, 39.0, 44.8, 49.0, 52.1],
      '30-39': [26.4, 31.0, 37.0, 42.1, 45.9],
      '40-49': [23.9, 27.7, 33.0, 37.8, 41.1],
      '50-59': [21.5, 24.6, 28.4, 32.4, 36.0],
      '60-69': [18.3, 20.9, 24.3, 27.3, 30.0],
      '70+': [16.2, 18.3, 20.8, 22.8, 24.3],
    },
  };

  function vo2AgeBand(age) {
    if (age < 30) return '20-29';
    if (age < 40) return '30-39';
    if (age < 50) return '40-49';
    if (age < 60) return '50-59';
    if (age < 70) return '60-69';
    return '70+';
  }

  function vo2FitnessRating(vo2, age, gender) {
    if (vo2 == null || !age || age < 18) return null;
    const sex = gender === 'female' ? 'female' : 'male';
    const cuts = VO2_BANDS[sex][vo2AgeBand(age)];
    const labels = ['Poor', 'Fair', 'Average', 'Good', 'Excellent', 'Superior'];
    let idx = 0;
    while (idx < cuts.length && vo2 >= cuts[idx]) idx += 1;
    return { label: labels[idx], band: vo2AgeBand(age), cuts: cuts };
  }

  function heartRateZones(hrMax, hrRest) {
    if (!hrMax || hrMax <= 0) return [];
    const zones = [
      { name: 'Zone 1 Recovery', low: 0.50, high: 0.60 },
      { name: 'Zone 2 Aerobic', low: 0.60, high: 0.70 },
      { name: 'Zone 3 Tempo', low: 0.70, high: 0.80 },
      { name: 'Zone 4 Threshold', low: 0.80, high: 0.90 },
      { name: 'Zone 5 VO2', low: 0.90, high: 1.00 },
    ];
    return zones.map(function (z) {
      let low;
      let high;
      if (hrRest && hrRest > 0 && hrMax > hrRest) {
        const reserve = hrMax - hrRest;
        low = Math.round(hrRest + reserve * z.low);
        high = Math.round(hrRest + reserve * z.high);
      } else {
        low = Math.round(hrMax * z.low);
        high = Math.round(hrMax * z.high);
      }
      return { name: z.name, low: low, high: high };
    });
  }

  // ============= CARB TARGETS =============
  // Diet-style midpoints: balanced 50% (45-55), low-carb 25% (20-30),
  // keto 8% (<10), high-carb athlete 60% (55-65). Carbs = 4 kcal/g.
  // Fiber: 14 g per 1,000 kcal (Institute of Medicine / NASEM DRI).
  function carbDietPercent(diet, goal) {
    const base = {
      balanced: 0.50,
      'low-carb': 0.25,
      keto: 0.08,
      athlete: 0.60,
    };
    let pct = base[diet] != null ? base[diet] : base.balanced;
    if (goal === 'endurance' && diet !== 'keto') pct = Math.min(0.65, pct + 0.05);
    if (goal === 'lose' && diet === 'balanced') pct = 0.45;
    if (goal === 'build' && diet === 'balanced') pct = 0.50;
    return pct;
  }

  function carbGoalFromMode(mode, currentGoal) {
    if (currentGoal === 'endurance' && mode === 'maintain') return 'endurance';
    if (mode === 'cut') return 'lose';
    if (mode === 'bulk') return 'build';
    return 'maintain';
  }

  function carbModeFromGoal(goal) {
    if (goal === 'lose') return 'cut';
    if (goal === 'build') return 'bulk';
    return 'maintain';
  }

  function carbPlan(targetKcal, diet, goal, meals, weightKg) {
    if (!targetKcal || targetKcal <= 0) return null;
    const mealCount = meals === 4 ? 4 : 3;
    const pct = carbDietPercent(diet, goal);
    let carbG = (targetKcal * pct) / 4;
    const proteinPerKg = goal === 'lose' ? 2.0 : 1.6;
    const proteinG = weightKg && weightKg > 0 ? proteinPerKg * weightKg : (targetKcal * 0.30) / 4;
    let fatG = (targetKcal - proteinG * 4 - carbG * 4) / 9;
    const fatFloor = weightKg && weightKg > 0 ? 0.6 * weightKg : (targetKcal * 0.20) / 9;
    if (fatG < fatFloor) {
      fatG = fatFloor;
      carbG = Math.max(0, (targetKcal - proteinG * 4 - fatG * 9) / 4);
    }
    const grams = Math.round(carbG);
    return {
      pct: Math.round((grams * 4 / targetKcal) * 100),
      grams: grams,
      kcal: grams * 4,
      perMeal: Math.round(grams / mealCount),
      fiber: Math.round((targetKcal / 1000) * 14),
      meals: mealCount,
      protein: Math.round(proteinG),
      fat: Math.round(fatG),
    };
  }

  // ============= ARMY / NAVY BODY FAT =============
  // Army 2023 one-site (AR 600-9 / Army Directive 2023-11), inches and pounds.
  // Men: %BF = -26.97 - (0.12 x lb) + (1.99 x abdomen in)
  // Women: %BF = -9.15 - (0.015 x lb) + (1.27 x abdomen in)
  // Round to the nearest whole percent, matching DA Form 5500/5501 samples.
  function armyOneSiteBodyFat(weightLb, abdomenIn, gender) {
    if (!weightLb || weightLb <= 0 || !abdomenIn || abdomenIn <= 0) return null;
    if (gender === 'female') return -9.15 - (0.015 * weightLb) + (1.27 * abdomenIn);
    return -26.97 - (0.12 * weightLb) + (1.99 * abdomenIn);
  }

  // Legacy Army multi-site uses the Hodgdon-Beckett equations. Army women
  // measure waist at the navel; Navy women measure at the narrowest point.
  function armyLegacyBodyFatMale(abdomenIn, neckIn, heightIn) {
    return navyBodyFatMale(abdomenIn, neckIn, heightIn);
  }

  function armyLegacyBodyFatFemale(waistIn, hipIn, neckIn, heightIn) {
    return navyBodyFatFemale(waistIn, hipIn, neckIn, heightIn);
  }

  // AR 600-9 Table B-2 maximum allowable percent body fat.
  function armyMaxBodyFat(age, gender) {
    if (!age || age < 17) return null;
    const female = gender === 'female';
    if (age <= 20) return female ? 30 : 20;
    if (age <= 27) return female ? 32 : 22;
    if (age <= 39) return female ? 34 : 24;
    return female ? 36 : 26;
  }

  function armyAgeBand(age) {
    if (age <= 20) return '17-20';
    if (age <= 27) return '21-27';
    if (age <= 39) return '28-39';
    return '40+';
  }

  function armyCompliance(bfRounded, age, gender) {
    const max = armyMaxBodyFat(age, gender);
    if (bfRounded == null || max == null) return null;
    return {
      max: max,
      band: armyAgeBand(age),
      pass: bfRounded <= max,
    };
  }

  // ============= STATS =============
  // Abramowitz-Stegun approximation, max error ~1.5e-7. Useful for z-score to percentile.
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    const a1 =  0.254829592, a2 = -0.284496736, a3 =  1.421413741;
    const a4 = -1.453152027, a5 =  1.061405429, p  =  0.3275911;
    const t = 1 / (1 + p * x);
    const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    return sign * y;
  }
  </script>
