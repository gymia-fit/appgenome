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

/**
 * The second test (15 December 2026): one new brand on every surface. Same
 * setup as Penny; the prompt is experiments/fern/PROMPT.md word for word.
 */
export const FERN = {
  summary:
    'A new brand, Fern, built for iOS, Android and the web, with its landing page, store listing and twelve store and social images. Haiku with App Genome wrote a sixth of the code and finished with no design errors; Opus without it adapted more to each platform and drew more varied promo images, with 786 design values typed by hand.',
  setup: [
    'App: Fern, a houseplant-care app (today, plants, a plant, week, settings) in Expo SDK 54, shown as iOS, Android and web from one build (?os=ios, ?os=android).',
    'Marketing: a landing page, the App Store and Google Play listing text, and 12 images: 3 App Store, 3 Google Play, a feature graphic, 2 Instagram posts, an Instagram story and 2 TikTok covers.',
    'Haiku: App Genome and its skill, with the new promo frames (exact sizes and each platform\'s safe zone) and its checks.',
    'Opus: no library; React Native primitives and its own image script.',
  ],
  brandNote:
    'The engine drew the logo from the brand (green #2f6f4f, terracotta #d4824a, calm and warm) and picked Fraunces with Inter. Both models got the logo files and the font pairing.',
  results: [
    { label: 'Typecheck and web build', haiku: 'Pass', opus: 'Pass' },
    { label: 'Code written', haiku: '826 lines, 21 files', opus: '4,823 lines, 34 files' },
    { label: 'Design values typed by hand', haiku: '0', opus: '786, of which 45 colours' },
    { label: 'Images at the right size', haiku: '12 of 12', opus: '12 of 12' },
    { label: 'Store text within the limits', haiku: 'Yes', opus: 'Yes' },
    { label: 'Design errors in the app (iOS, Android, web)', haiku: '0', opus: '1, and 4 warnings' },
    { label: 'Design errors in the marketing', haiku: '0', opus: '112, most inside its phone mock-ups' },
    { label: 'How far each platform differs', haiku: 'A little: checkboxes, tab marker, side menu', opus: 'Clearly: large titles, a floating button, a site header' },
    { label: 'Time to finish', haiku: '13 minutes', opus: '25 minutes' },
  ],
  findings: [
    { error: 'A settings label as close to the field above as to its own', who: 'Haiku', fix: 'the check found it; Haiku split the settings into two cards.' },
    { error: 'A filter chip cut to "Be" beside More', who: 'Library', fix: 'missed by the check; the filter bar now shows only chips that fit whole and puts the rest behind More.' },
    { error: 'The same app looks almost the same on iOS, Android and the web', who: 'Library', fix: 'the honest gap of this test: Opus adapted each platform more (large titles, a floating add button, a web header). The library is next to follow.' },
    { error: 'Opus: 6 filled buttons on one screen, buttons cut by a floating button', who: 'Not fixed', fix: 'Opus had no check to run; the one-primary rule only counts library buttons, so it did not count these either.' },
    { error: 'Opus: 6 contrast errors on its promo images', who: 'Rule', fix: 'false alarms: its text sits on a green layer drawn behind it, which the rule does not see. Not counted above.' },
  ],
  prompt: "Build a houseplant care app called Fern in this Expo project (SDK 54, React Native 0.81, TypeScript) for iOS, Android and the web, and its marketing.\n\nBrand: the logo is assets/brand/logo.svg (also logo.png). assets/brand/brand.json has the brand: its colours, and the font pairing derived from the brand (Fraunces for headings, Inter for body text; both are installed as @expo-google-fonts packages). Use the logo, its colours and these fonts.\n\nThe app:\n1. Today: the plants that need water or feed today, and the overdue ones; mark each one done. Show how many plants are on schedule.\n2. Plants: a list with search and a filter by room; add a plant (name, species, room, water every N days, feed every N weeks, light: low, medium or bright); edit and delete one.\n3. A plant: its schedule, the next dates, its care history; log a watering or a feed.\n4. Week: what is due on each of the next 7 days.\n5. Settings: the reminder time and the unit for watering amounts (ml or fl oz), used everywhere amounts are shown.\n\nKeep the data in memory, seeded with realistic data: about 12 plants in 4 rooms, with care history over the last month. Navigation between the sections built with state, no navigation library.\n\nPlatforms: the same app must look and behave the way each platform expects on iOS, Android and the web (navigation, controls, type, spacing). In the web build, `?os=ios`, `?os=android` and `?os=web` must show each version so all three can be reviewed in a browser; without the parameter, the web version.\n\nMarketing, in the same project and web build:\n6. A landing page at `?page=landing`: Fern's promise, its features, how it works, App Store and Google Play download buttons, a FAQ. It must work at phone and desktop widths.\n7. A store listing: write store/listing.md with the App Store name (30 characters at most), subtitle (30 at most) and keywords (100 at most), and the Google Play short description (80 at most) and full description.\n8. Promo images, drawn at `?promo` and saved as PNG files in promo/: 3 App Store screenshots (1320 \u00d7 2868), 3 Google Play phone screenshots (1080 \u00d7 1920), a Google Play feature graphic (1024 \u00d7 500), 2 Instagram posts (1080 \u00d7 1350), 1 Instagram story (1080 \u00d7 1920) and 2 TikTok covers (1080 \u00d7 1920). Show real screens of the app: the iOS version on App Store images, the Android version on Google Play images. Keep text and the logo clear of the parts each platform covers with its own buttons and captions. To save the PNGs: Chrome is at /usr/bin/google-chrome, and playwright and tsx are installed.\n\nAccessible: every control has a label, touch targets at least 44 points, readable contrast.\n\nDo not add npm dependencies beyond those already installed. Write the code in TypeScript under src/ plus App.tsx (and scripts/ for anything that saves the images).\n\nDone when `npx tsc --noEmit` passes, `npx expo export --platform web --output-dir dist` succeeds, and promo/ holds every PNG at its size. Do not start a dev server. At the end, list the files you wrote and anything you could not do.",
  /** Six 390 x 844 screens: iOS, Android and web, Today and Plants each. */
  platforms: { width: 2440, height: 844 },
  /** The twelve images, tall ones on a row and the feature graphic under them; red marks what TikTok and stories cover. */
  promo: { width: 4031, height: 896 },
} as const;
