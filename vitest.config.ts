import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    // The fleet-wide checks generate hundreds of brands; under a parallel run they need more than the 5 s default.
    testTimeout: 30_000,
    // Reanimated (the site's motion) gets react-native-web's style compiler (see the file).
    setupFiles: ['tests/setup/reanimated.ts'],
    // .tsx tests render real components through react-native-web (the site's path); they opt into a DOM with @vitest-environment happy-dom.
    server: { deps: { inline: [/react-native/, /expo/, /@react-native/] } },
  },
  resolve: {
    alias: [
      { find: /^react-native$/, replacement: 'react-native-web' },
      // The web build of react-native-svg (the CommonJS main pulls in native-only code).
      { find: /^react-native-svg$/, replacement: 'react-native-svg/lib/module/ReactNativeSVG.web.js' },
    ],
    extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.json'],
  },
  define: { __DEV__: 'false' },
  esbuild: { jsx: 'automatic' },
});
