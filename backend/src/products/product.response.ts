import type { Product } from '../generated/prisma/client';

export interface ProductResponse {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
}

// Fields are listed by hand, so a new database column is never public by accident
export function toProductResponse(product: Product): ProductResponse {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    imageUrl: product.imageUrl,
    priceCents: product.priceCents,
    stock: product.stock,
  };
}
