import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.PORT) || 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: `test-results/${PORT}`,
  reporter: 'list',
  fullyParallel: true,
  timeout: 90_000, // vários agentes renderizam 1708x960 ao mesmo tempo
  workers: 4,
  use: { baseURL: `http://127.0.0.1:${PORT}`, viewport: { width: 854, height: 480 } },
  webServer: { command: 'node scripts/serve.mjs', url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: true, env: { PORT: String(PORT) } },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }]
});
