import { defineConfig, devices } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';
import e2eSettings from './e2e/e2e-settings.json' with { type: 'json' };

const STATIC_PORT = e2eSettings.ports.static;

export default defineConfig({
  outputDir: './playwright-artifacts',
  forbidOnly: !!process.env['CI'],
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${STATIC_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      ...defineBddProject({
        name: 'e2e',
        features: e2eSettings.bddFeatures,
        steps: e2eSettings.bddSteps,
      }),
      use: { ...devices['Desktop Chrome'] },
      fullyParallel: false,
      workers: 1,
    },
  ],
  webServer: [
    {
      command: 'node ./e2e/serve-dist.mjs',
      port: STATIC_PORT,
      reuseExistingServer: !process.env['CI'],
      timeout: 30_000,
    },
  ],
});
