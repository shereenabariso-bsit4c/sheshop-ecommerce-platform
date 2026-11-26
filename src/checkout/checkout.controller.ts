import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { CartJwtGuard } from '../cart/guards/cart-jwt.guard';
import type { CartAuthenticatedRequest } from '../cart/guards/cart-jwt.guard';

// Added alongside the existing OrdersController without replacing its CRUD code.
@Controller('orders')
@UseGuards(CartJwtGuard)
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  // POST /orders/checkout - the body is intentionally empty.
  @Post('checkout')
  checkout(@Req() request: CartAuthenticatedRequest) {
    return this.checkoutService.checkout(request.customerId);
  }
}

// Separate prefix avoids collision with an existing GET /orders/:id route.
@Controller('my-orders')
@UseGuards(CartJwtGuard)
export class MyOrdersController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Get()
  getMyOrders(@Req() request: CartAuthenticatedRequest) {
    return this.checkoutService.getMyOrders(request.customerId);
  }

  @Get(':id')
  getMyOrder(
    @Req() request: CartAuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.checkoutService.getMyOrder(request.customerId, id);
  }
}
