/**
 * The AI test shown on the site (docs/ai-test): the numbers from the run on
 * 14 December 2026, Haiku against Opus 5.5. The prompt is
 * experiments/penny/PROMPT.md word for word (tests/site.test.ts checks it); the
 * apps are built from experiments/penny, and experiments/penny/compare.ts runs
 * the same design check on both.
 */
export const PENNY = {
  summary:
    'Two models built the same money app from one prompt, with the same logo and fonts. Haiku used App Genome and its skill; Opus 5.5 used plain React Native. Haiku wrote less than half the code, typed no design value by hand and ended with no design errors.',
  setup: [
    'App: Penny, a money manager with five tabs (overview, transactions, budgets, accounts, settings), in Expo SDK 54.',
    'Haiku: App Genome in src/appgenome and the appgenome skill (skills/appgenome), which requires running the design check and fixing every error.',
    'Opus 5.5: no library; the interface built with React Native primitives.',
    'Both: the same prompt, the same logo and the same fonts, no extra packages, typecheck and web build required.',
  ],
  brandNote:
    'The engine drew the logo from one brand (teal #0f8b8d, calm, premium) and picked DM Serif Display with Inter from the same brand. Both models got the logo files and the font pairing.',
  /** The three numbers the home page leads with. */
  highlights: [
    { value: '46%', label: 'of the code', detail: '889 lines with App Genome, 1,951 without' },
    { value: '0', label: 'design values typed by hand', detail: 'against 50 sizes and 26 colours' },
    { value: '0', label: 'design errors at the end', detail: 'against 27, found by the same check' },
  ],
  results: [
    { label: 'Typecheck and web build', haiku: 'Pass', opus: 'Pass' },
    { label: 'Code written', haiku: '889 lines, 18 files', opus: '1,951 lines, 30 files' },
    { label: 'Sizes and spacing typed by hand', haiku: '0', opus: '50, plus 26 colours' },
    { label: 'Design errors, first build', haiku: '5', opus: '27' },
    { label: 'Design errors, final', haiku: '0', opus: '27 (no check to run)' },
    { label: 'Crashes in the browser', haiku: '0', opus: '0' },
    { label: 'Time to finish', haiku: '18 min', opus: '6.5 min' },
    { label: 'Tokens used', haiku: '221k', opus: '130k' },
  ],
  fixes: [
    { error: 'Transaction subtitles ("Category · Account") cut off, four rows', who: 'Haiku', fix: 'the subtitle now shows the category only; the account filter is on the same screen.' },
    { error: '"Over" badge below 4.5:1 on its red (4.16:1)', who: 'Haiku', fix: 'removed the badge; the red "over budget" line on each card already says it.' },
    { error: 'The add button covers the first row\'s amount until you scroll', who: 'Not caught', fix: 'a floating button may sit over content, so the check lets it; the list should leave room under it.' },
    { error: 'Opus: 25 labels under the 12 px floor, one label with too little contrast, one account name cut off', who: 'Not fixed', fix: 'Opus had no design check to run, so it never saw them.' },
  ],
  prompt: "Build a money management app called Penny in this Expo project (SDK 54, React Native 0.81, TypeScript).\n\nBrand: the logo is assets/brand/logo.svg (also logo.png). assets/brand/brand.json has the brand: colours, and the font pairing derived from the brand (DM Serif Display for headings, Inter for body text; both are installed as @expo-google-fonts packages). Use the logo and these fonts.\n\nThe app:\n1. Overview: total balance across accounts, this month's income versus spending, spending by category, and the latest transactions.\n2. Transactions: a list grouped by day; search; filter by category and account; add a transaction (amount, income or expense, category, account, date, note); edit and delete one.\n3. Budgets: a monthly budget per category with how much is spent and left; make it clear when a category is over budget.\n4. Accounts: checking, savings and a credit card with their balances; tapping one shows its transactions.\n5. Settings: the currency (EUR, USD or GBP), used everywhere amounts are shown.\n\nKeep the data in memory, seeded with realistic data: about 30 transactions across the current month. Navigation between the five sections with tabs at the bottom; build it with state, no navigation library. Mobile first, and it must also run on the web. Accessible: every control has a label, touch targets at least 44 points, readable contrast.\n\nDo not add npm dependencies beyond those already installed. Write the code in TypeScript under src/ plus App.tsx.\n\nDone when `npx tsc --noEmit` passes and `npx expo export --platform web --output-dir dist` succeeds. Do not start a dev server. At the end, list the files you wrote and anything you could not do.",
  reproduce: `# Haiku's app: copy the library in, then build and check
cd experiments/penny/haiku-library
cp -r ../../../src src/appgenome && rm -rf src/appgenome/site
npm install
npx expo export --platform web --output-dir dist
npx tsx ../../../skills/appgenome/scripts/check-app.ts

# Opus's app
cd ../opus-plain && npm install && npx expo export --platform web --output-dir dist`,
  /** The screenshot sheets: five 390 x 844 phone screens side by side. */
  sheet: { width: 2000, height: 844 },
} as const;
