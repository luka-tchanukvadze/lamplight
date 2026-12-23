import { testDatabaseUrl } from './test-database-url';

// Runs before the app is imported. ConfigModule never overrides a variable that
// is already set, so the app connects here and not to the development database
process.env.DATABASE_URL = testDatabaseUrl();
