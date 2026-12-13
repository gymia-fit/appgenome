Build a money management app called Penny in this Expo project (SDK 54, React Native 0.81, TypeScript).

Brand: the logo is assets/brand/logo.svg (also logo.png). assets/brand/brand.json has the brand: colours, and the font pairing derived from the brand (DM Serif Display for headings, Inter for body text; both are installed as @expo-google-fonts packages). Use the logo and these fonts.

The app:
1. Overview: total balance across accounts, this month's income versus spending, spending by category, and the latest transactions.
2. Transactions: a list grouped by day; search; filter by category and account; add a transaction (amount, income or expense, category, account, date, note); edit and delete one.
3. Budgets: a monthly budget per category with how much is spent and left; make it clear when a category is over budget.
4. Accounts: checking, savings and a credit card with their balances; tapping one shows its transactions.
5. Settings: the currency (EUR, USD or GBP), used everywhere amounts are shown.

Keep the data in memory, seeded with realistic data: about 30 transactions across the current month. Navigation between the five sections with tabs at the bottom; build it with state, no navigation library. Mobile first, and it must also run on the web. Accessible: every control has a label, touch targets at least 44 points, readable contrast.

Do not add npm dependencies beyond those already installed. Write the code in TypeScript under src/ plus App.tsx.

Done when `npx tsc --noEmit` passes and `npx expo export --platform web --output-dir dist` succeeds. Do not start a dev server. At the end, list the files you wrote and anything you could not do.
