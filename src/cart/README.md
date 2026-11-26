# SheShop Cart — NestJS drop-in module

## Installation

1. Copy this complete `cart` directory into your existing `SHESHOP-BACKEND/src/` folder. Merge/replace your earlier unfinished Cart files when prompted. **Do not copy it into `frontend/src`.**
2. In `src/app.module.ts`, ensure the following import exists:

   ```ts
   import { CartModule } from './cart/cart.module';
   ```

   Add `CartModule` exactly once to the existing `@Module({ imports: [...] })` array. Keep all existing modules and TypeORM configuration.
3. Confirm `ConfigModule.forRoot({ isGlobal: true, ... })` is already configured, and that `.env` defines `JWT_SECRET` with the same value used for `/auth/login`.
4. The required `cart_items` table already exists in `sheshop_db`; keep `synchronize: false`. Do not run another CREATE TABLE.
5. Start the backend with `npm run start:dev` from the project root. Expect NestJS to map four cart routes.

## REST routes

All routes require `Authorization: Bearer <customerJwt>`, validated on the backend. Only `role: customer` is accepted; the customer ID is taken from the signed JWT's `sub` claim, **not** from the request body.

| Method | URL | Body |
| --- | --- | --- |
| GET | `/cart` | None |
| POST | `/cart/items` | `{ "productId": 1, "quantity": 2 }` |
| PATCH | `/cart/items/:id` | `{ "quantity": 1 }` |
| DELETE | `/cart/items/:id` | None |

`/cart/items/:id` uses the **cart item ID** returned by GET `/cart`, not the product ID.

A typical GET `/cart` result:

```json
{
  "items": [
    {"cartItemId": 1, "productId": 1, "productName": "Example", "quantity": 2,
     "unitPrice": "499.00", "subtotal": "998.00", "availableStock": 10}
  ],
  "itemCount": 2,
  "totalAmount": "998.00"
}
```

## Behavior

- No hardcoded customer ID or price.
- Only real products from the MySQL `products` table can be added.
- Adding the same product again increases its quantity rather than creating a duplicate row.
- Quantities must be positive integers and cannot exceed currently available stock.
- Updating/removing another customer's cart item returns 404.
- Get Cart uses current prices from the database; MySQL remains authoritative.
- `JWT_SECRET` is used to verify signature and token expiration.
- Invalid/missing/expired JWT -> 401. Non-customer JWT -> 403.

## Important limitations

This module **does not perform checkout, reserve stock, decrement stock, or create orders**. Those must be implemented together with `order_items` as a single transaction, with another stock check at checkout. Adding a product to a cart does not guarantee it will remain in stock.

The React frontend's current shopping cart is still local/demo state; it will not start persisting automatically. Next, call these APIs from `frontend/src/App.jsx` and use the logged-in customer's Bearer JWT. Do not trust client-supplied customer IDs, totals, or prices.

The module was prepared from the MySQL table structures shown in the conversation and the established JWT payload (`sub`, `email`, `role`). It has not been compiled inside your local Windows project; check the NestJS terminal after copying it.
