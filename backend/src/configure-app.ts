import { type INestApplication, ValidationPipe } from '@nestjs/common';

// Shared by main.ts and the integration tests, so the tests run against the
// same validation rules as the real server
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      // Fields that are not in the DTO are dropped. This is what makes a price
      // sent by the client disappear
      whitelist: true,
      transform: true,
    }),
  );
}
