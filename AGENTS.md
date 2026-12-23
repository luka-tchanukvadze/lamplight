# AGENTS.md - Mini Checkout

The one rules file for every AI tool.
Read this and ASSIGNMENT.md before changing anything. When a decision changes, update this file in the same session.

## What this is

A small full-stack shop: a product catalog, a cart and a checkout. The task is in ASSIGNMENT.md.
People clone the repo and run it on their own computers. Nothing is hosted or deployed.
The goal is a small, reliable, well-tested project where every line has a reason. Quality over feature count.

## Rules

- Nothing personal in the repo: no names, email addresses, employers, local file paths, private projects or personal dates. This covers code, comments, docs, test data, screenshots and image metadata. The only names allowed are the photo credits in README.md.
- No secrets in the repo. Only `.env.example` files with local development values. `.env` and `.env.local` stay ignored by git.
- Local only. Everything must run with the steps in README.md on a clean machine (Windows, macOS or Linux). No cloud service, paid API or account.
- README.md must always match the real code: commands, ports, env variables, scripts. After a change, run its steps again or update them.
- Never commit or push unless asked.
- Simple, readable code. No extra libraries or abstractions without a clear need. Comments explain reasons and constraints, not syntax.
- Every bonus feature needs a test that proves it works. A concurrency test must have been seen failing with the protection removed.
- Plain English in docs and comments. No em dashes or en dashes (use a hyphen or rephrase). Keep ASSIGNMENT.md exactly as received.
- Do not invent numbers or claims in the README.
- Images: only files that may legally be shipped in a public repo, stored in the repo and not hotlinked. Record source and license in README.md.

## Stack

- `backend/`: NestJS 11, Prisma 7 with the `pg` driver adapter, PostgreSQL 17, class-validator. Jest and Supertest.
- `frontend/`: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, React Query. Vitest and Testing Library.
- `e2e/`: Playwright, for the few flows that need a real browser and the real API. It uses the test database and empties it first.
- `docker-compose.yml`: PostgreSQL only, with one database for development and one for tests. The apps run with npm on the host.
- Ports: frontend 3000, backend 3001, PostgreSQL 5434 on the host.
- Node 22.13 or newer in the 22 line, or Node 24 and up. Vitest and jsdom set this minimum.

## Data model

- `Product`: slug, name, description, imageUrl, priceCents, stock.
- `Order`: status, subtotalCents, shippingCents, totalCents, idempotencyKey (unique, optional).
- `OrderItem`: orderId, productId, quantity, unitPriceCents and lineTotalCents (copied at order time).
- Money is whole cents in integers. No floats.
- CHECK constraints in the migration keep stock and price at zero or more. They are written by hand, so keep them when the migration changes.

## API

- `GET /products`
- `POST /cart/quote` with `{ items: [{ productId, quantity }] }`: totals and stock problems. Reads only.
- `POST /orders` with the same body (and the same DTO) and an optional `Idempotency-Key` header (UUID).
- `GET /orders/:id`
- `PATCH /orders/:id/status` with `{ status }`.
- Business errors carry a `code`, for example `INSUFFICIENT_STOCK`.

## Decisions

- Prices come from the database only. The DTO has no price field, so the validation pipe drops one that is sent.
- The quote and the order use the same functions in `backend/src/cart/pricing.ts`.
- Stock is taken with a conditional UPDATE (`stock >= quantity` in the WHERE) inside the order transaction. A count of 0 means it is short, and the whole transaction rolls back with a 409.
- Lines are merged and sorted by product id, so two orders always lock rows in the same order and cannot deadlock.
- The order row is inserted before stock is taken. A duplicate request then waits on the unique key, instead of failing on the stock its twin just took.
- A status change has the allowed old statuses in its WHERE, so two cancels cannot return stock twice.
- Statuses: PENDING to PAID or CANCELLED, PAID to CANCELLED. CANCELLED is final.
- Shipping is $7.00, and free from $100.00. It exists so that subtotal and total differ.
- The cart lives in localStorage and holds ids and quantities only. React Query owns everything that comes from the server. There is no global state library, `useSyncExternalStore` is enough.
- The idempotency key belongs to the saved cart and is made when the cart changes, never when the button is pressed. Two tabs that order at the same moment would otherwise make two keys, and two orders.
- A checkout is saved in localStorage (`frontend/src/lib/checkout.ts`) with its key and items before it is sent. Until the server answers, only that same checkout can be sent again.
- Only a 4xx is an answer. A lost connection, a timeout or a 5xx is a doubt, because the order may be saved.
- After an order the cart loses what was ordered, and is not emptied. Another tab may have added something.
- What has to happen after an order is in the `useMutation` options and not in `mutate()`, because those callbacks are skipped when the page is gone.
- Do not extend a DTO to add a rule to a field it already has. class-validator then drops the inherited rules of that field.

## Design

- The shop is called Lamplight: things for a desk after dark. The cord in the header is the theme switch.
- Colors are the tokens in `frontend/src/app/globals.css`. Components use raw colors in two places only: the hero, which is a night photo in both themes, and the lamp cord, which always glows.
- Two corner sizes (tile and well). Buttons are pills or circles of at least 44px. Small actions inside a sentence are underlined text.
- Check changes at phone (from 320px, also sideways), tablet and desktop width, with the lamp on and off.

## Not built, on purpose

- Accounts and access control. Whoever has an order id can open and change that order.
- Real payment. "Mark as paid" stands in for it.
- Asking again when a price changed between the cart and the order.
- Paging in the catalog, and releasing the stock of orders that are never paid.
