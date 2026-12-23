import 'dotenv/config';

// The tests delete every row, so they refuse to run on anything that is not
// clearly a test database
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;

  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set, copy .env.example to .env');
  }

  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must name a database ending in _test');
  }

  return url;
}
