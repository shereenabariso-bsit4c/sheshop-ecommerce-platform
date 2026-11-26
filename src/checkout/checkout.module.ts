import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckoutController, MyOrdersController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { OrderItem } from './order-item.entity';
import { CartJwtGuard } from '../cart/guards/cart-jwt.guard';

@Module({
  imports: [JwtModule.register({}), TypeOrmModule.forFeature([OrderItem])],
  controllers: [CheckoutController, MyOrdersController],
  providers: [CheckoutService, CartJwtGuard],
})
export class CheckoutModule {}
