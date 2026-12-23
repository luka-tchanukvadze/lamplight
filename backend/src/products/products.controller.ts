import { Controller, Get } from '@nestjs/common';
import { type ProductResponse, toProductResponse } from './product.response';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  async list(): Promise<ProductResponse[]> {
    const products = await this.products.list();

    return products.map(toProductResponse);
  }
}
