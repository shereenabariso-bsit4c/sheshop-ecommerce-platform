
import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import type { Request } from 'express';

import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';

type AuthenticatedRequest = Request & {
  user: {
    id?: number;
    userId?: number;
    sub?: number;
    role?: string;
  };
};

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // CREATE USER / REGISTER
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  // GET ALL USERS - ADMIN ONLY
  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    this.checkAdmin(req);
    return this.usersService.findAll();
  }

  // GET USER BY ID - ADMIN OR OWN ACCOUNT
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAccess(req, id);
    return this.usersService.findOne(id);
  }

  // UPDATE USER - ADMIN OR OWN ACCOUNT
  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAccess(req, id);
    return this.usersService.update(id, updateUserDto);
  }

  // DELETE USER - ADMIN OR OWN ACCOUNT
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAccess(req, id);
    return this.usersService.remove(id);
  }

  private checkAdmin(req: AuthenticatedRequest) {
    if (req.user?.role !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }
  }

  private checkAccess(
    req: AuthenticatedRequest,
    targetId: number,
  ) {
    const currentUserId =
      req.user?.id ?? req.user?.userId ?? req.user?.sub;

    if (
      req.user?.role !== 'admin' &&
      Number(currentUserId) !== targetId
    ) {
      throw new ForbiddenException(
        'You can only access your own account',
      );
    }
  }
}
