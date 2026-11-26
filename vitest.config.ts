import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const BROWSER_SPECS = 'src/**/*.browser.spec.{ts,tsx}';

export default defineConfig({
  plugins: [react()],
  test: {
    bail: 1,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.spec.{ts,tsx}'],
          exclude: ['**/node_modules/**', '**/e2e/**', BROWSER_SPECS],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          fileParallelism: false,
          include: [BROWSER_SPECS],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
