// Responsive checks — see RESPONSIVE.md. Run with `npm run test:responsive`.
const { defineConfig } = require('@playwright/test');

const PORT = process.env.RESPONSIVE_PORT || 4320;

module.exports = defineConfig({
  testDir: './tests',
  outputDir: './tests/.results',
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'chromium',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'node server.js',
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
