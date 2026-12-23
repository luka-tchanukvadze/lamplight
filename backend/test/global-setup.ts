import { execSync } from 'node:child_process';
import { testDatabaseUrl } from './test-database-url';

// The same migrations a real install runs, so the tests also prove they work
export default function globalSetup(): void {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
    stdio: 'pipe',
  });
}
