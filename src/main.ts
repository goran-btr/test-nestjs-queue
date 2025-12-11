import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  console.log('==========================================');
  console.log('🌐 Starting HTTP SERVER mode');
  console.log('==========================================');

  const app = await NestFactory.create(AppModule);

  await app.listen(3000);

  console.log('==========================================');
  console.log('✅ HTTP Server running on http://localhost:3000');
  console.log('📝 Endpoints:');
  console.log('   POST http://localhost:3000/add-job');
  console.log('   GET  http://localhost:3000/queue-info');
  console.log('   GET  http://localhost:3000/health');
  console.log('==========================================');
}

bootstrap();
