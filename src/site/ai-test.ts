/**
 * The AI test shown on the site (docs/ai-test): the numbers from the run on
 * 13 December 2026. The prompt is experiments/penny/PROMPT.md word for word
 * (tests/site.test.ts checks it); the apps are built from experiments/penny.
 */
export const PENNY = {
  summary:
    'Two models built the same money app from one prompt, with the same logo and fonts. Haiku used App Genome and its skill; Opus used plain React Native. Haiku wrote a third of the code, typed no design value by hand and ended with no design errors.',
  setup: [
    'App: Penny, a money manager with five tabs (overview, transactions, budgets, accounts, settings), in Expo SDK 54.',
    'Haiku: App Genome in src/appgenome and the appgenome skill (skills/appgenome), which requires running the design check and fixing every error.',
    'Opus: no library; the interface built with React Native primitives.',
    'Both: the same prompt, the same logo and the same fonts, no extra packages, typecheck and web build required.',
  ],
  brandNote:
    'The engine drew the logo from one brand (teal #0f8b8d, calm, premium) and picked DM Serif Display with Inter from the same brand. Both models got the logo files and the font pairing.',
  /** The three numbers the home page leads with. */
  highlights: [
    { value: '⅓', label: 'of the code', detail: '858 lines with App Genome, 2,414 without' },
    { value: '0', label: 'design values typed by hand', detail: 'against 58 sizes and 20 colours' },
    { value: '0', label: 'design errors at the end', detail: 'against 25, found by the same check' },
  ],
  results: [
    { label: 'Typecheck and web build', haiku: 'Pass', opus: 'Pass' },
    { label: 'Code written', haiku: '858 lines, 17 files', opus: '2,414 lines, 18 files' },
    { label: 'Sizes and spacing typed by hand', haiku: '0', opus: '58, plus 20 colours' },
    { label: 'Design errors, first build', haiku: '13', opus: '25' },
    { label: 'Design errors, final', haiku: '0', opus: '25 (no check to run)' },
    { label: 'Crashes in the browser', haiku: '0', opus: '0' },
  ],
  fixes: [
    { error: 'Text unreadable on the balance banner (1.6:1)', who: 'Library', fix: 'an accent card now gives everything inside it the accent\'s own text colour, checked at 4.5:1.' },
    { error: 'Tab label "Transactions" cut off', who: 'Haiku', fix: 'renamed the tab "Activity", following the skill\'s rule of one short word per tab.' },
    { error: '"Spending this month" cut off in a stat tile', who: 'Haiku', fix: 'shortened the tiles to "Income" and "Spent"; the month is already in the title.' },
    { error: 'Page titles reported as cut off', who: 'Rule', fix: 'a false alarm from a tall display face; the rule now counts only a really hidden line.' },
    { error: 'Opus: tab labels at 11 px, under the 12 px floor', who: 'Not fixed', fix: 'Opus had no design check to run, so it never saw them.' },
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
