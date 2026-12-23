# Mini Checkout

A small full-stack shop. Browse products, fill a cart, place an order, then pay for it or cancel it. Orders are stored in PostgreSQL.

- **Prices are calculated on the server.** The browser sends product ids and quantities, never a price.
- **Stock cannot be oversold.** When two people buy the last item at the same moment, one gets it and the other gets a clear message.
- **An order is saved completely or not at all**, in one database transaction.
- **Pressing the button twice, or losing the connection halfway, makes one order.** The browser finds it again, also after a reload.

![The shop](docs/shop.webp)

| Cart, with the lamp on | Order, on a phone |
| --- | --- |
| ![The cart drawer](docs/cart.webp) | ![An order on a phone](docs/order-phone.webp) |

## Tech stack

- Backend: NestJS 11, Prisma 7, PostgreSQL 17
- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS 4, React Query
- Tests: Jest and Supertest (backend), Vitest and Testing Library (frontend), Playwright (both together)
- Docker Compose runs PostgreSQL only

## Requirements

- Node.js 22.13 or newer in the 22 line, or Node.js 24 and up
- Docker with Docker Compose
- An internet connection for the first start, to download packages, the PostgreSQL image and two fonts

Ports 3000 (frontend), 3001 (backend) and 5434 (PostgreSQL) have to be free.

## Run it locally

The commands work in PowerShell on Windows and in a terminal on macOS and Linux.

1. Clone the repository and start PostgreSQL. `--wait` returns when the database is ready.

   ```bash
   git clone <repository-url> mini-checkout
   cd mini-checkout
   docker compose up -d --wait
   ```

2. Start the backend on http://localhost:3001.

   ```bash
   cd backend
   cp .env.example .env
   npm ci
   npx prisma migrate deploy
   npm run seed
   npm run start:dev
   ```

   The values in `.env.example` work as they are. `npm ci` installs the exact versions from the lock file and also generates the Prisma client. `migrate deploy` creates the tables, and `seed` adds twelve products. Run `seed` again at any time to put prices and stock back. It keeps existing orders and does not count them, so an order that is cancelled after that adds its items on top of the fresh stock. For a completely clean start, use `docker compose down -v` and repeat the steps.

3. In a second terminal, start the frontend from the project folder.

   ```bash
   cd frontend
   cp .env.example .env.local
   npm ci
   npm run dev
   ```

4. Open http://localhost:3000. The cord in the header switches the lamp, which is the light and dark theme.

### See the stock protection work

The 35mm Rangefinder has a stock of 1. Open the shop in a normal window and in a private window, add the camera in both, and go to checkout in both. Place both orders. The first one goes through, and the second one is told that the camera just sold out.

## Run the tests

PostgreSQL has to be running for the integration tests. They use a separate database, `mini_checkout_test`, create its tables themselves, and never touch the development data.

```bash
cd backend
npm test            # unit tests: prices, cart lines, status rules
npm run test:e2e    # integration tests: HTTP requests against a real database

cd ../frontend
npm test            # cart rules, checkout, order page
```

Both folders also have `npm run lint` and `npm run typecheck`.

The browser tests buy from the real shop: two buyers for the last camera, a lost answer, two tabs, a small phone. They empty the test database, and build and start both apps on it, so stop your own two servers first. Steps 2 and 3 above have to be done once.

```bash
cd e2e
npm ci
npx playwright install chromium --only-shell    # downloads a browser, once
npm test
```

## How it works

```
browser                         backend                      PostgreSQL
  cart: ids and quantities
  (localStorage)
      | POST /cart/quote  --->  prices and stock  <--------  product
      | <--- totals
      |
      | POST /orders      --->  one transaction:
                                  read prices     <--------  product
                                  write the order  -------->  order, order_item
                                  take the stock   -------->  product
      | <--- the order, or 409 and nothing was saved
```

### Technical choices

- **PostgreSQL**, because the hard part of this project is stock under parallel orders. Row locks, transactions, unique keys and CHECK constraints solve that in one place.
- **NestJS**, because it brings a clear structure and request validation, so the code that is left is about orders.
- **The cart lives in the browser.** There are no accounts, so there is nobody to store it for on the server. It holds ids and quantities, and the server prices it on every change.
- **React Query** for everything that comes from the server. The cart is one small list and needs no state library.

### API

| Route | Body | Answer |
| --- | --- | --- |
| `GET /products` | | The catalog with current price and stock |
| `POST /cart/quote` | A cart, see below | Line totals, subtotal, shipping, total and stock problems. Saves nothing |
| `POST /orders` | A cart, with an optional `Idempotency-Key` header (a UUID) | 201 with the order, or 409 with the products that are short |
| `GET /orders/:id` | | The order with its items |
| `PATCH /orders/:id/status` | `{ "status": "PAID" }` or `"CANCELLED"` | The order, or 409 if the change is not allowed |

A cart has at most 50 lines with a quantity from 1 to 99:

```json
{
  "items": [{ "productId": "aaaaaaaa-0000-4000-8000-000000000000", "quantity": 2 }]
}
```

### Money

Amounts are whole cents in integer columns, because floats cannot store every decimal exactly. The quote and the order share the same functions ([pricing.ts](backend/src/cart/pricing.ts)). Shipping is $7.00, and free from $100.00.

Each order item keeps its own copy of the price, so a later price change does not alter old orders.

### Stock and parallel orders

The order takes stock with one conditional update per product ([orders.service.ts](backend/src/orders/orders.service.ts)):

```sql
UPDATE product SET stock = stock - 1 WHERE id = '...' AND stock >= 1
```

Reading the stock first and writing it afterwards would leave a gap in which two buyers both read 1. With a single statement, PostgreSQL locks the row, the second buyer waits, and the condition is then checked against the new stock. If no row matches, the whole transaction is rolled back.

- Products are always updated in the same order, so two carts with the same products cannot block each other for ever.
- A CHECK constraint in the database refuses negative stock, as a second line of defense.
- The [concurrency tests](backend/test/concurrency.e2e-spec.ts) slow every query down a little, so that the orders really overlap.

### Retries

The browser sends a random key with each order. The key is unique in the database, so a second request with the same key gets the first order back instead of creating another one.

The key is saved together with the cart, and changes when the cart changes. Two tabs show the same cart, so they send the same key, even when both buttons are pressed at the same moment.

The key and the items are also saved as "sent" before the order goes out ([checkout.ts](frontend/src/lib/checkout.ts)), and there are three ways it can end:

- **The order was made.** What was ordered leaves the cart. Anything added meanwhile, also in another tab, stays.
- **It was refused**, for example because the stock is short. The cart stays, and nothing was saved under its key.
- **There is no answer**: the connection broke, the server failed or 15 seconds passed. The order may exist, so the browser does not guess. It offers to send exactly the same order again, which gives back the first one if there is one.

### Order status

`PENDING` can become `PAID` or `CANCELLED`, and `PAID` can become `CANCELLED`. Cancelling returns the stock, exactly once. Anything else is a 409.

## Limits

These are left out on purpose, to keep the project small:

- There are no accounts. Whoever has the id of an order can open and change it. The ids are random, but that is not access control.
- There is no real payment. The "Mark as paid" button stands in for it.
- The order uses the price at that moment. If a price changed after the cart was shown, the buyer sees the new total on the order page, before paying, and can cancel. A real shop would ask first.
- An order that is never paid keeps its stock until somebody cancels it. A real shop would release it after some time.

## Stop and clean up

```bash
docker compose down        # stop PostgreSQL and keep the data
docker compose down -v     # stop it and delete the data
```

## Images

All photos are published under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) and were found through [Openverse](https://openverse.org). They are cropped and converted to WebP, and some text on the screen in `hero-desk.webp` is blurred. They are in `frontend/public/`.

| File | Photo by | Source |
| --- | --- | --- |
| `products/desk-lamp.webp` | Tatiana Lapina | [StockSnap](https://stocksnap.io/photo/macbook-laptop-DPZPTWJ07T) |
| `products/headphones.webp` | Corey Blaz | [StockSnap](https://stocksnap.io/photo/headphones-audio-1Y69ONYCCZ) |
| `products/notebook.webp` | Negative Space | [StockSnap](https://stocksnap.io/photo/notebook-pen-2H0QPGDVGZ) |
| `products/pen.webp` | Negative Space | [StockSnap](https://stocksnap.io/photo/notebook-pen-KQD17S0BRO) |
| `products/alarm-clock.webp` | Aphiwat Chuangchoem | [StockSnap](https://stocksnap.io/photo/vintage-alarm-1HDO9I6J22) |
| `products/jar-candle.webp` | Burst | [StockSnap](https://stocksnap.io/photo/candle-jar-SHPHVPLC7T) |
| `products/pillar-candles.webp` | Bango Renders | [StockSnap](https://stocksnap.io/photo/candles-table-EQNZNTPSFI) |
| `products/enamel-mug.webp` | Sylwia Bartyzel | [StockSnap](https://stocksnap.io/photo/coffee-mug-6D1M1USFFO) |
| `products/black-mug.webp` | Bench Accounting | [StockSnap](https://stocksnap.io/photo/office-desk-0NML1Q2CFH) |
| `products/rucksack.webp` | Jakob Owens | [StockSnap](https://stocksnap.io/photo/bag-backpack-THRCTPZSJP) |
| `products/film-camera.webp` | Kristin Hardwick | [StockSnap](https://stocksnap.io/photo/camera-lense-HGRFPBWTEJ) |
| `products/desk-plant.webp` | Kristin Hardwick | [StockSnap](https://stocksnap.io/photo/desk-plant-IQA0LYSXKC) |
| `hero-desk.webp` | Lee Campbell | [StockSnap](https://stocksnap.io/photo/office-work-N0ZRKV9CI6) |
