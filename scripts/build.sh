#!/usr/bin/env bash
# Build script for VitalDash.
# Rebuilds the homepage and any standalone calculator pages listed in SLUGS.
# Also compiles minified Tailwind CSS to styles.css.
# Run from project root: bash scripts/build.sh

set -euo pipefail

cd "$(dirname "$0")/.."

# ============================================================================
# Compiled Tailwind CSS (committed so static deploys need no runtime build)
# ============================================================================
if [[ ! -x node_modules/.bin/tailwindcss ]]; then
  npm install
fi
npx tailwindcss -i ./src/input.css -o ./styles.css --minify
CSS_HASH="$(sha256sum styles.css | awk '{print substr($1,1,8)}')"

# ============================================================================
# Homepage build
# ============================================================================
cat src/01-head.html \
    src/02-form.html \
    src/03-results.html \
    src/04-script-calc.js \
    src/05-script-render.js \
    src/shared/page-footer.html \
    src/shared/analytics-events.html \
    src/shared/cookie-banner.html \
  > index.html

BUILT_PAGES=("index.html")

# ============================================================================
# Calculator pages
# Add a slug here once src/pages/{slug}-head.html, src/pages/{slug}-main.html,
# and src/calcs/{slug}.js all exist. Output filename: {slug}-calculator.html
# ============================================================================
SLUGS=("body-fat" "calorie-deficit" "protein-intake" "water-intake" "tdee" "macro" "bmr" "maintenance-calorie" "weight-loss" "one-rep-max" "bmi" "calories-burned" "sleep" "running-pace" "ffmi" "vo2-max" "carb" "army-body-fat")
# Add slugs as their pages and JS files land in src/pages/ and src/calcs/.

for slug in "${SLUGS[@]}"; do
  head_file="src/pages/${slug}-head.html"
  main_file="src/pages/${slug}-main.html"
  calc_file="src/calcs/${slug}.js"
  out_file="${slug}-calculator.html"

  for f in "$head_file" "$main_file" "$calc_file"; do
    if [[ ! -f "$f" ]]; then
      echo "ERROR: missing $f for slug '$slug'" >&2
      exit 1
    fi
  done

  cat "$head_file" \
      src/shared/calc-page-head.html \
      src/shared/page-header.html \
      "$main_file" \
      src/shared/calc-page-footer.html \
      src/shared/formulas.js \
      src/shared/affiliate-cards.js \
      src/shared/plan-card.html \
      src/shared/plan-card.js \
      "$calc_file" \
      src/shared/analytics-events.html \
      src/shared/cookie-banner.html \
    > "$out_file"

  BUILT_PAGES+=("$out_file")
done

# ============================================================================
# Guides hub and articles
# Hub output: guides/index.html (served at /guides/)
# Article output: guides/{slug}.html (served at /guides/{slug})
# ============================================================================
mkdir -p guides
GUIDE_SLUGS=(
  "how-much-calorie-deficit-to-lose-weight"
  "how-long-to-lose-20-pounds"
  "how-much-protein-to-build-muscle"
  "how-to-calculate-macros-for-weight-loss"
  "sleep-cycles-explained"
  "running-pace-chart"
  "what-is-a-good-ffmi"
  "vo2-max-chart-by-age"
)

hub_head="src/guides/index-head.html"
hub_main="src/guides/index-main.html"
for f in "$hub_head" "$hub_main"; do
  if [[ ! -f "$f" ]]; then
    echo "ERROR: missing $f for guides hub" >&2
    exit 1
  fi
done

cat "$hub_head" \
    src/shared/guide-page-head.html \
    src/shared/page-header.html \
    "$hub_main" \
    src/shared/calc-page-footer.html \
    src/shared/guide-page-script.html \
    src/shared/analytics-events.html \
    src/shared/cookie-banner.html \
  > guides/index.html
BUILT_PAGES+=("guides/index.html")

for slug in "${GUIDE_SLUGS[@]}"; do
  head_file="src/guides/${slug}-head.html"
  main_file="src/guides/${slug}-main.html"
  out_file="guides/${slug}.html"

  for f in "$head_file" "$main_file"; do
    if [[ ! -f "$f" ]]; then
      echo "ERROR: missing $f for guide '$slug'" >&2
      exit 1
    fi
  done

  cat "$head_file" \
      src/shared/guide-page-head.html \
      src/shared/page-header.html \
      "$main_file" \
      src/shared/calc-page-footer.html \
      src/shared/guide-page-script.html \
      src/shared/analytics-events.html \
      src/shared/cookie-banner.html \
    > "$out_file"

  BUILT_PAGES+=("$out_file")
done

# Cache-bust compiled CSS on every public HTML page. Nginx caches .css for 1 year.
ALL_PAGES=(
  index.html
  body-fat-calculator.html
  calorie-deficit-calculator.html
  protein-intake-calculator.html
  water-intake-calculator.html
  tdee-calculator.html
  macro-calculator.html
  bmr-calculator.html
  maintenance-calorie-calculator.html
  weight-loss-calculator.html
  one-rep-max-calculator.html
  bmi-calculator.html
  calories-burned-calculator.html
  sleep-calculator.html
  running-pace-calculator.html
  ffmi-calculator.html
  vo2-max-calculator.html
  carb-calculator.html
  army-body-fat-calculator.html
  privacy.html
  terms.html
  cookies.html
  about.html
  methodology.html
  contact.html
  disclaimer.html
  guides/index.html
  guides/how-much-calorie-deficit-to-lose-weight.html
  guides/how-long-to-lose-20-pounds.html
  guides/how-much-protein-to-build-muscle.html
  guides/how-to-calculate-macros-for-weight-loss.html
  guides/sleep-cycles-explained.html
  guides/running-pace-chart.html
  guides/what-is-a-good-ffmi.html
  guides/vo2-max-chart-by-age.html
)

for page in "${ALL_PAGES[@]}"; do
  if [[ ! -f "$page" ]]; then
    echo "ERROR: missing $page for CSS cache-bust" >&2
    exit 1
  fi
  sed -i -E "s|href=\"/styles\\.css(\\?v=[^\"]*)?\"|href=\"/styles.css?v=${CSS_HASH}\"|g" "$page"
done

echo "Done. Rebuilt: ${BUILT_PAGES[*]} styles.css?v=${CSS_HASH}"
