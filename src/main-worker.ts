import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  console.log('==========================================');
  console.log('👷 Starting WORKER-ONLY mode');
  console.log('==========================================');

  // Postavi environment variable da omogućiš workers
  process.env.ENABLE_WORKERS = 'true';

  // Kreira aplikaciju ali NE sluša na portu
  // Alternativa 1: Koristi microservice mode (bez HTTP servera)
  const app = await NestFactory.createApplicationContext(AppModule);

  console.log('==========================================');
  console.log('✅ Worker instance started (NO HTTP SERVER)');
  console.log('👷 Processing jobs from test-queue');
  console.log('⚙️  Concurrency: 5 workers');
  console.log('==========================================');

  // Aplikacija ostaje aktivna i procesira job-ove
  // Ne zatvara se jer workers rade u pozadini
}

bootstrap();
