
import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller()
export class AppController {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  @Get()
  getHello(): string {
    return 'SheShop Backend is Running!';
  }

  @Get('db-test')
  async testDatabase() {
    const result = await this.dataSource.query(
      'SELECT VERSION() AS version, DATABASE() AS db'
    );

    return {
      message: 'MySQL connection successful!',
      database: result[0].db,
      version: result[0].version,
    };
  }
}