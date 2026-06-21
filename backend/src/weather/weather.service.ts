import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression, SchedulerRegistry } from '@nestjs/schedule';
import { UsersService } from '../users/users.service';

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleWeatherAlerts() {
    const approvedUsers = await this.usersService.getApprovedUsers();
    if (approvedUsers.length === 0) {
      this.logger.log('No approved users to alert this minute.');
      return;
    }
    approvedUsers.forEach((user) => {
      this.logger.log(
        `Weather alert for approved user ${user.email} (id: ${user.id}) - Severe weather simulated!`,
      );
    });
  }
}
