import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { CartItemsDto } from '../cart/dto/cart-items.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { type OrderResponse, toOrderResponse } from './order.response';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  async create(
    @Body() dto: CartItemsDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<OrderResponse> {
    // By hand, because @Headers does not accept a pipe. The header is optional
    // but a broken one is refused, so nobody believes they are protected
    if (idempotencyKey !== undefined && !isUUID(idempotencyKey)) {
      throw new BadRequestException('Idempotency-Key must be a UUID');
    }

    return toOrderResponse(await this.orders.create(dto.items, idempotencyKey));
  }

  @Get(':id')
  async get(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.get(id));
  }

  @Patch(':id/status')
  async changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.changeStatus(id, dto.status));
  }
}
