import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ApiAccessGuard } from './api-access.guard';
import { SensitiveFieldsInterceptor } from './sensitive-fields.interceptor';

@Module({
  imports: [JwtModule.register({})],
  providers: [
    { provide: APP_GUARD, useClass: ApiAccessGuard },
    { provide: APP_INTERCEPTOR, useClass: SensitiveFieldsInterceptor },
  ],
})
export class SecurityModule {}
