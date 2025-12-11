import { Controller, Post, Get, Body } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Post('add-job')
  async addJob(@Body() body: any) {
    return this.appService.addJob(body);
  }

  @Get('queue-info')
  async getQueueInfo() {
    return this.appService.getQueueInfo();
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      mode: process.env.ENABLE_WORKERS === 'true' ? 'HTTP + WORKERS' : 'HTTP ONLY',
      timestamp: new Date().toISOString(),
    };
  }
}
