import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

// The stock numbers are chosen to show every state: plenty, a few left, the
// last one (two buyers can race for the film camera) and sold out
const products = [
  {
    slug: 'arc-desk-lamp',
    name: 'Arc Desk Lamp',
    description:
      'A bent steel arm and a wide shade that keeps light on the page.',
    imageUrl: '/products/desk-lamp.webp',
    priceCents: 8900,
    stock: 14,
  },
  {
    slug: 'studio-headphones',
    name: 'Studio Headphones',
    description: 'Soft leather pads and a braided cable. The house can sleep.',
    imageUrl: '/products/headphones.webp',
    priceCents: 14900,
    stock: 8,
  },
  {
    slug: 'lay-flat-notebook',
    name: 'Lay-Flat Notebook',
    description: 'Lined cream paper, bound to stay open where you left it.',
    imageUrl: '/products/notebook.webp',
    priceCents: 1800,
    stock: 60,
  },
  {
    slug: 'enamel-mug',
    name: 'Birch Enamel Mug',
    description: 'Printed with a row of bare trees. Survives being dropped.',
    imageUrl: '/products/enamel-mug.webp',
    priceCents: 1650,
    stock: 32,
  },
  {
    slug: 'film-camera',
    name: '35mm Rangefinder',
    description: 'Restored by hand, with its leather strap. We found only one.',
    imageUrl: '/products/film-camera.webp',
    priceCents: 21500,
    stock: 1,
  },
  {
    slug: 'twin-bell-clock',
    name: 'Twin Bell Clock',
    description:
      'Tells you it is late, and then tells everybody it is morning.',
    imageUrl: '/products/alarm-clock.webp',
    priceCents: 3400,
    stock: 3,
  },
  {
    slug: 'jar-candle',
    name: 'Cedar Jar Candle',
    description: 'Soy wax in a glass jar with a brass lid to put it out.',
    imageUrl: '/products/jar-candle.webp',
    priceCents: 2200,
    stock: 25,
  },
  {
    slug: 'steel-ballpoint',
    name: 'Steel Ballpoint',
    description: 'Heavy enough to slow you down and make you write clearly.',
    imageUrl: '/products/pen.webp',
    priceCents: 2800,
    stock: 40,
  },
  {
    slug: 'field-rucksack',
    name: 'Field Rucksack',
    description: 'Waxed canvas and leather straps, with room for a laptop.',
    imageUrl: '/products/rucksack.webp',
    priceCents: 12800,
    stock: 6,
  },
  {
    slug: 'pillar-candles',
    name: 'Pillar Candle Set',
    description: 'Four unscented pillars in three heights, best lit together.',
    imageUrl: '/products/pillar-candles.webp',
    priceCents: 3600,
    stock: 0,
  },
  {
    slug: 'potted-boxwood',
    name: 'Potted Boxwood',
    description:
      'A small evergreen in a white pot. Forgives a missed watering.',
    imageUrl: '/products/desk-plant.webp',
    priceCents: 2400,
    stock: 11,
  },
  {
    slug: 'midnight-mug',
    name: 'Midnight Mug',
    description: 'Matte black stoneware that holds a proper large coffee.',
    imageUrl: '/products/black-mug.webp',
    priceCents: 1900,
    stock: 27,
  },
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main(): Promise<void> {
  // Upsert, so running it again puts prices and stock back without touching
  // the orders that point at these products. Those orders are not counted: if
  // one is cancelled later, its items are added on top of the fresh stock
  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      create: product,
      update: product,
    });
  }

  console.log(`Seeded ${products.length} products`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
