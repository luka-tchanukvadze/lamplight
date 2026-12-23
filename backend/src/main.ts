import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  configureApp(app);

  // The browser calls this API from another port, which counts as another origin
  app.enableCors({
    origin: config.get<string>('FRONTEND_ORIGIN', 'http://localhost:3000'),
    // The browser asks for permission before a JSON request. Let it remember the
    // answer, or every change of the cart is two requests
    maxAge: 600,
  });

  // Without this the database pool is not closed when the process is stopped
  app.enableShutdownHooks();

  const port = config.get<string>('PORT', '3001');
  await app.listen(port);

  new Logger('Bootstrap').log(`API ready on http://localhost:${port}`);
}

void bootstrap();
