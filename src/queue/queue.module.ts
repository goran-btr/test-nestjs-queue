import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TestQueueProcessor } from './queue.processor';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: 'localhost',
        port: 6379,
      },
    }),
    BullModule.registerQueue({
      name: 'test-queue',
    }),
  ],
  providers: [
    // Processor će biti registrovan samo ako je ENABLE_WORKERS=true
    ...(process.env.ENABLE_WORKERS === 'true' ? [TestQueueProcessor] : []),
  ],
  exports: [BullModule],
})
export class QueueModule {
  constructor() {
    console.log('🔧 QueueModule initialized');
    console.log('⚙️  ENABLE_WORKERS:', process.env.ENABLE_WORKERS);
    console.log(
      '👷 Workers enabled:',
      process.env.ENABLE_WORKERS === 'true' ? 'YES' : 'NO',
    );
  }
}
