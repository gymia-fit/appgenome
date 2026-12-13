// Static hosting under a sub-path (GitHub Pages serves /<repo>/) needs a base URL.
// Local dev leaves it empty so the app keeps running at the server root.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL ?? '' },
});
