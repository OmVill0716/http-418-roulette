import { defineConfig, devices } from '@playwright/test';

// `npm run test:local` sets PLAYWRIGHT_START_WORKER=1: Playwright builds the app, starts its own
// local Worker on a dedicated port, and stops it after the run.
// Otherwise tests run against an already running Worker (default http://127.0.0.1:8787),
// or the URL given in PLAYWRIGHT_BASE_URL.
const startWorker = process.env.PLAYWRIGHT_START_WORKER === '1';
const managedWorkerURL = 'http://127.0.0.1:8790';
const baseURL = startWorker ? managedWorkerURL : (process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:8787');

const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } };
const mobile = { ...devices['Pixel 7'] };

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    // Pure checks of the shared slot definition and response validation. No browser or server.
    { name: 'unit', testDir: './tests/unit' },
    // Real API contract against the running Worker (real draws).
    { name: 'api', testDir: './tests/e2e', testMatch: 'brew.spec.ts' },
    // Deterministic browser fixtures: /api/brew is answered by page.route().
    { name: 'ui-desktop', testDir: './tests/ui', use: desktop },
    { name: 'ui-mobile', testDir: './tests/ui', use: mobile },
    // E2E from the real game screen through the running Worker.
    { name: 'e2e-desktop', testDir: './tests/e2e', testMatch: ['game.spec.ts', 'browser-api.spec.ts'], use: desktop },
    { name: 'e2e-mobile', testDir: './tests/e2e', testMatch: 'game.spec.ts', use: mobile },
  ],
  webServer: startWorker
    ? {
        command: 'npm run build && npm run preview -- --port 8790',
        url: managedWorkerURL,
        reuseExistingServer: false,
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
      }
    : undefined,
});
