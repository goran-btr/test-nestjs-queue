import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('test-queue', {
  concurrency: 5, // Broj worker-a po queue-u
})
export class TestQueueProcessor extends WorkerHost {
  constructor() {
    super();
    console.log('✅ TestQueueProcessor instance created!');
  }

  async process(job: Job<any>): Promise<any> {
    console.log(`🔄 Processing job ${job.id} with data:`, job.data);
    console.log(`📊 Worker processing at: ${new Date().toISOString()}`);

    // Simuliraj neki posao
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(`✅ Job ${job.id} completed!`);
    return { processed: true, jobId: job.id };
  }
}
