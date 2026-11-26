
import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { LoginDto } from './dto/login.dto';

import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  @Post('login')
  login(
    @Body() body: LoginDto,
  ) {
    if (!body?.email || !body?.password) {
      throw new BadRequestException(
        'Email and password are required',
      );
    }

    return this.authService.login(
      body.email,
      body.password,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('protected')
  getProtected(@Req() request: Request) {
    return {
      message: 'You accessed a protected route!',
    };
  }
}