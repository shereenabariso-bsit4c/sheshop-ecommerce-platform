# SheShop — NestJS + MySQL + React

This project contains one NestJS/TypeORM backend and one React/Vite frontend in `frontend/`.
The React UI uses live MySQL products, JWT authentication, a persistent customer cart, and a transactional pending-order checkout. There is **no payment processor**. Password reset is deliberately **local development only** and prints an expiring reset URL to the backend terminal.

## Private local setup

1. Install Node.js and MySQL. Keep your existing `sheshop_db` database. **Back it up before modifications.**
2. Create a new private `.env` at the backend root using `.env.example` as a guide. Fill in your own MySQL username/password and a strong random `JWT_SECRET`. Do not put real credentials in Git.
3. Run the separate statements in `database/02_shopping_and_reset_tables.sql` only if your existing shopping/reset tables have not already been created. Existing data is not deleted. Leave TypeORM `synchronize: false`.
4. From the root, run `npm install`.
5. From `frontend/`, run `npm install`.
6. From the root, run `npm run dev:all` to start NestJS and Vite together. Or use `npm run start:dev` (root) and `npm run dev` (`frontend/`) in two terminals.
7. Open `http://localhost:5173`. The API listens on `http://localhost:3000` by default.

## Commands

- `npm run build` — compile backend.
- `npm run check:api` — read-only live API smoke test; run after setting up your private database.
- `npm run test -- --runInBand` — unit tests (Jest; run locally after installing packages).
- `cd frontend && npm run build` — build React frontend.

## API resource overview

- Public: `GET /products`, `GET /categories`, `POST /users` (register), `POST /auth/login`.
- Customer JWT: `GET/POST/PATCH/DELETE /cart...`, `POST /orders/checkout`, `GET /my-orders`, `GET /my-orders/:id`, own `GET/PATCH/DELETE /users/:id`.
- Admin JWT: mutations on `/products`, `/categories`; legacy `/orders` CRUD; `/users` list and management.
- Development-only: `POST /auth/forgot-password`, `POST /auth/reset-password` (single-use 15-minute links to local terminal).

## Security properties

- JWT includes customer ID, email, role, and a password-version fingerprint; changing/resetting a password invalidates previously issued tokens.
- Backend verifies current user identity/role and checks access before requests are processed. Customer carts/orders cannot be accessed through another user's ID.
- Password hashes are hidden from API responses. Passwords and JWTs are not stored in the React browser storage.
- Checkout uses verified JWT identity, reads product prices from MySQL, checks stock, saves order and line items, and updates stock/clears cart in one transaction. No client-supplied price/total/user ID is accepted.
- Password-reset links exist in terminal logs only and are never delivered by email. This mode is **not for deployment**.

## Folder overview

- `src/` NestJS modules; `src/security/` authorization policy; `src/checkout/` purchase logic.
- `frontend/src/` React storefront, account screens, cart, checkout modal.
- `database/` additive SQL for local databases.
- `scripts/` local development and read-only API checks.
- `.env.example` non-secret configuration template. The real `.env` is private and excluded from the ZIP.

## Deployment caveats

This is a coursework/development backend. It has no payment integration, production email reset delivery, distributed rate limiting, server-side logout/revocation of individual JWTs, or deployment monitoring. Do not expose it publicly without configuring those controls. Legacy admin Orders CRUD is retained for the instructor CRUD requirement; customers should purchase exclusively via `/orders/checkout`.

## SheShop — GitHub Demo Setup

This repository contains the NestJS backend, React customer storefront, Admin Portal, and a separate MySQL demo database.

### Requirements

- Node.js and npm
- MySQL 8.0 or later
- Git (if cloning the repository)

Docker is not required.

### 1. Install dependencies

Open a terminal inside the project folder.

Run `npm ci` to install the backend dependencies.

Then open the `frontend` folder and run `npm ci` to install the React dependencies.

### 2. Import the demo database

Import `database/sheshop_github_demo.sql` into MySQL using the MySQL command-line client.

The SQL file creates a separate database named `sheshop_github_demo` containing:

- 30 products
- 10 categories
- One demo administrator account
- All 7 application tables and their relationships

Customer accounts, shopping carts, orders, and password-reset records are initially empty.

Import the SQL file into a fresh demo database only. Do not import it into your existing personal SheShop database.

### 3. Configure environment files

Copy `.env.example` to `.env` in the backend project folder.

Set your local MySQL username and password. Keep the database name as `sheshop_github_demo` and replace the example `JWT_SECRET` with a private random secret.

In the frontend folder, copy `.env.example` to `.env`.

Never commit either private `.env` file to GitHub.

### 4. Start SheShop

From the project root, run `npm run dev:all`.

Open:

- Customer Storefront: http://localhost:5173
- Admin Portal: http://localhost:5173/admin
- Backend API: http://localhost:3000

### 5. Demo Administrator Login

**Email:** `admin-test@example.com`

**Password:** `SheShopDemo!2026`

These credentials are intended only for testing the local demo database. Do not use them on a public deployment.

### 6. Test the Application

Log in as the demo administrator to manage products, categories, users, and orders.

To test the customer experience, create a new customer account through the storefront, add products to the cart, and complete checkout.

The demo database is independent of the developer's private database.