import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  // No CORS: browsers never call this API directly. The Next.js server
  // forwards requests to it (web/app/api/generate/route.ts).
  await app.listen(process.env.PORT ?? 4000);
}
await bootstrap();
