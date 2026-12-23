import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsObject,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MAX_LINES, MAX_QUANTITY } from '../cart-lines';

// There is no price here on purpose. A price sent by the client is not in this
// class, so the ValidationPipe removes it before any of our code runs
export class CartItemDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY)
  quantity!: number;
}

// The body of both the quote and the order. Do not extend this class to add a
// rule to "items": class-validator then drops every rule written here
export class CartItemsDto {
  @IsArray()
  @ArrayMaxSize(MAX_LINES)
  // ValidateNested alone lets a list through where an item should be
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CartItemDto)
  items!: CartItemDto[];
}
