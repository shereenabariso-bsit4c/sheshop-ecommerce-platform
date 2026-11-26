import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartJwtGuard } from './guards/cart-jwt.guard';
import type { CartAuthenticatedRequest } from './guards/cart-jwt.guard';

@Controller('cart')
@UseGuards(CartJwtGuard)
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  // GET /cart
  @Get()
  getCart(@Req() req: CartAuthenticatedRequest) {
    return this.cartService.getCart(req.customerId);
  }

  // POST /cart/items
  @Post('items')
  addItem(
    @Req() req: CartAuthenticatedRequest,
    @Body() dto: AddCartItemDto,
  ) {
    return this.cartService.addItem(
      req.customerId,
      dto.productId,
      dto.quantity,
    );
  }

  // PATCH /cart/items/:id
  @Patch('items/:id')
  updateItem(
    @Req() req: CartAuthenticatedRequest,
    @Param('id', ParseIntPipe) cartItemId: number,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartService.updateQuantity(
      req.customerId,
      cartItemId,
      dto.quantity,
    );
  }

  // DELETE /cart/items/:id
  @Delete('items/:id')
  removeItem(
    @Req() req: CartAuthenticatedRequest,
    @Param('id', ParseIntPipe) cartItemId: number,
  ) {
    return this.cartService.removeItem(req.customerId, cartItemId);
  }
}
