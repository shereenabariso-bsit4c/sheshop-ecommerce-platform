# SheShop Live Cart — frontend integration

This folder is a **drop-in replacement for `SHESHOP-BACKEND/frontend`**, based on your existing storefront. It requires that you have already copied `SheShop-Cart-Complete.zip/cart` into `SHESHOP-BACKEND/src/cart` and registered `CartModule` in `src/app.module.ts`.

## Installation (Windows / VS Code)

1. Back up your current `frontend/src/App.jsx` and `frontend/src/styles.css` if you've made custom changes.
2. Copy the files from this package into your existing `SHESHOP-BACKEND/frontend/` folder, replacing only matching frontend files. **Do not replace the backend's root `package.json`, `.env`, or `src`.**
3. From the project root, run `npm run start:dev` in one terminal (NestJS, port 3000).
4. In a second terminal, run `cd frontend`, then `npm install` if required, then `npm run dev` (React, usually port 5173).
5. Open `http://localhost:5173`, click **My Account** and sign in as a customer. The **Shop** page automatically loads products from MySQL, and Add to Cart writes to the `cart_items` table.

## Backend routes consumed

- `GET /products`, `GET /categories`
- `POST /users` (signup); `POST /auth/login` (login)
- `GET /cart`; `POST /cart/items`; `PATCH /cart/items/:id`; `DELETE /cart/items/:id`

## Behavior and safety

- Uses real product IDs and prices from MySQL; no demo catalog or fake orders.
- Uses the signed-in customer's JWT; no hardcoded `userId` or total.
- JWT stays in React memory only. Reloading the tab or closing the browser clears it and requires another sign-in. No `localStorage`, `sessionStorage`, or cookie storage.
- Password is cleared from the React form after login attempts; no console printing of credentials.
- The backend independently verifies signatures and user roles; the frontend is not an authorization boundary.
- Decrease quantity button is greyed out at 1; Remove is separate.
- Checkout button is **disabled** because `order_items`, stock transaction, and `POST /orders/checkout` have not been built yet. Existing `POST /orders` is not used, as it accepts arbitrary prices.
- If `GET /cart` returns 404, CartModule is not registered or mapped. If 401, token is invalid or expired. If CORS fails, allow `http://localhost:5173` in NestJS `main.ts`.
- `cart_items` table must already exist. Do not create it again.
