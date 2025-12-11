import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class AppService {
  constructor(
    @InjectQueue('test-queue')
    private readonly testQueue: Queue,
  ) {}

  async addJob(data: any) {
    const job = await this.testQueue.add('test-job', data);
    console.log(`➕ Job ${job.id} added to queue at ${new Date().toISOString()}`);
    return {
      message: 'Job added to queue',
      jobId: job.id,
      data,
    };
  }

  async getQueueInfo() {
    const waiting = await this.testQueue.getWaitingCount();
    const active = await this.testQueue.getActiveCount();
    const completed = await this.testQueue.getCompletedCount();
    const failed = await this.testQueue.getFailedCount();

    return {
      queue: 'test-queue',
      waiting,
      active,
      completed,
      failed,
    };
  }
}
