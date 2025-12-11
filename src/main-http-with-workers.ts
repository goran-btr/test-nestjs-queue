import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  console.log('==========================================');
  console.log('🌐 + 👷 Starting HTTP + WORKERS mode');
  console.log('==========================================');

  // Postavi environment variable da omogućiš workers
  process.env.ENABLE_WORKERS = 'true';

  const app = await NestFactory.create(AppModule);

  await app.listen(3001);

  console.log('==========================================');
  console.log('✅ HTTP + Workers Server running on http://localhost:3001');
  console.log('📝 Endpoints:');
  console.log('   POST http://localhost:3001/add-job');
  console.log('   GET  http://localhost:3001/queue-info');
  console.log('   GET  http://localhost:3001/health');
  console.log('👷 Also processing jobs from test-queue');
  console.log('==========================================');
}

bootstrap();
