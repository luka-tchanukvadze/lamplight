import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CartService, type Quote } from './cart.service';
import { CartItemsDto } from './dto/cart-items.dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  // POST because the cart travels in the body, 200 because nothing is created
  @Post('quote')
  @HttpCode(200)
  quote(@Body() dto: CartItemsDto): Promise<Quote> {
    return this.cart.quote(dto.items);
  }
}
