import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig, devices } from '@playwright/test';

// The orders go to the same database as the integration tests, so a test run
// never touches the shop you are using
const { TEST_DATABASE_URL = '' } = parseEnv(readFileSync('../backend/.env', 'utf8'));

if (!TEST_DATABASE_URL.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL in backend/.env must name a database ending in _test');
}

export default defineConfig({
  testDir: './tests',
  forbidOnly: true,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  // The real thing: both apps built for production. Neither reuses a server that
  // is already running, because that one could be using the development database
  webServer: [
    {
      command: [
        'npx prisma migrate deploy',
        'npx prisma db execute --file ../e2e/empty-test-database.sql',
        'npm run seed',
        'npm run build',
        'npm run start:prod',
      ].join(' && '),
      cwd: '../backend',
      env: { DATABASE_URL: TEST_DATABASE_URL },
      url: 'http://localhost:3001/products',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'npm run build && npm run start',
      cwd: '../frontend',
      // Playwright sets this to "test", and Next.js cannot build with that
      env: { NODE_ENV: 'production' },
      url: 'http://localhost:3000/checkout',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
