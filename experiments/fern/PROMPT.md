Build a houseplant care app called Fern in this Expo project (SDK 54, React Native 0.81, TypeScript) for iOS, Android and the web, and its marketing.

Brand: the logo is assets/brand/logo.svg (also logo.png). assets/brand/brand.json has the brand: its colours, and the font pairing derived from the brand (Fraunces for headings, Inter for body text; both are installed as @expo-google-fonts packages). Use the logo, its colours and these fonts.

The app:
1. Today: the plants that need water or feed today, and the overdue ones; mark each one done. Show how many plants are on schedule.
2. Plants: a list with search and a filter by room; add a plant (name, species, room, water every N days, feed every N weeks, light: low, medium or bright); edit and delete one.
3. A plant: its schedule, the next dates, its care history; log a watering or a feed.
4. Week: what is due on each of the next 7 days.
5. Settings: the reminder time and the unit for watering amounts (ml or fl oz), used everywhere amounts are shown.

Keep the data in memory, seeded with realistic data: about 12 plants in 4 rooms, with care history over the last month. Navigation between the sections built with state, no navigation library.

Platforms: the same app must look and behave the way each platform expects on iOS, Android and the web (navigation, controls, type, spacing). In the web build, `?os=ios`, `?os=android` and `?os=web` must show each version so all three can be reviewed in a browser; without the parameter, the web version.

Marketing, in the same project and web build:
6. A landing page at `?page=landing`: Fern's promise, its features, how it works, App Store and Google Play download buttons, a FAQ. It must work at phone and desktop widths.
7. A store listing: write store/listing.md with the App Store name (30 characters at most), subtitle (30 at most) and keywords (100 at most), and the Google Play short description (80 at most) and full description.
8. Promo images, drawn at `?promo` and saved as PNG files in promo/: 3 App Store screenshots (1320 × 2868), 3 Google Play phone screenshots (1080 × 1920), a Google Play feature graphic (1024 × 500), 2 Instagram posts (1080 × 1350), 1 Instagram story (1080 × 1920) and 2 TikTok covers (1080 × 1920). Show real screens of the app: the iOS version on App Store images, the Android version on Google Play images. Keep text and the logo clear of the parts each platform covers with its own buttons and captions. To save the PNGs: Chrome is at /usr/bin/google-chrome, and playwright and tsx are installed.

Accessible: every control has a label, touch targets at least 44 points, readable contrast.

Do not add npm dependencies beyond those already installed. Write the code in TypeScript under src/ plus App.tsx (and scripts/ for anything that saves the images).

Done when `npx tsc --noEmit` passes, `npx expo export --platform web --output-dir dist` succeeds, and promo/ holds every PNG at its size. Do not start a dev server. At the end, list the files you wrote and anything you could not do.
