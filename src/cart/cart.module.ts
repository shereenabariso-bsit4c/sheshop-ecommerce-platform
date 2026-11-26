import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartController } from './cart.controller';
import { CartItem } from './cart-item.entity';
import { CartService } from './cart.service';
import { CartJwtGuard } from './guards/cart-jwt.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([CartItem]),
    // JWT_SECRET is supplied to verifyAsync by CartJwtGuard.
    JwtModule.register({}),
  ],
  controllers: [CartController],
  providers: [CartService, CartJwtGuard],
})
export class CartModule {}
