# SheShop Admin UI

Admin frontend files. Accessible at `/admin` after updating `frontend/src/main.jsx`.

- `AdminApp.jsx`: authenticated admin layout, data loading, navigation and mutation handling.
- `Login.jsx`: admin login, verifies account role via NestJS.
- `Dashboard.jsx`: live catalog/customer/order overview and low-stock warnings.
- `Products.jsx`: product catalog CRUD.
- `Categories.jsx`: category CRUD.
- `Orders.jsx`: order status management; displays order items if backend returns them.
- `Customers.jsx`: customer management with no role editor.
- `api.js`: live API requests and formatting helpers.
- `ui.jsx`: dialogs, confirmations, toasts and shared elements.
- `admin.css`: responsive standalone admin styling.

Backend base URL: `VITE_API_URL` or default `http://localhost:3000`.
Token is stored in React state only, never in browser storage.
