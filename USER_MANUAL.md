# Go Nirman User Manual

## 1. Welcome to Go Nirman

Go Nirman is a building-material marketplace for discovering local suppliers, comparing construction materials, placing procurement orders, and following fulfilment through delivery.

The application has five main areas:

1. The public marketplace.
2. Customer procurement and order tracking.
3. Vendor catalogue and order management.
4. Operations monitoring and fulfilment support.
5. Super Admin platform management.

The development build uses an in-memory H2 database. Restarting the backend resets seeded development data.

## 2. Starting the Application

Open two PowerShell terminals.

### Start the backend

```powershell
Set-Location C:\Users\Admin\Desktop\GoNirman\backend
$env:SPRING_PROFILES_ACTIVE="dev"
.\mvnw.cmd spring-boot:run
```

Wait until Maven reports that GoNirman has started. The backend is normally available at:

`http://localhost:8080`

Its API begins at:

`http://localhost:8080/api`

### Start the frontend

```powershell
Set-Location C:\Users\Admin\Desktop\GoNirman\frontend
npm install
npm run dev
```

Open the URL printed by Vite, normally:

`http://localhost:5173`

If another process is using port 5173, use the alternate URL printed in the terminal, commonly `http://127.0.0.1:5174`.

## 3. Accounts and Login

### Development demo accounts

All seeded accounts use the password `Password@123`.

| Role | Email | Use |
|---|---|---|
| Super Admin | `admin@gonirman.local` | Platform-wide management |
| Operations Manager | `operations@gonirman.local` | Operational reviews and fulfilment |
| Vendor | `vendor@gonirman.local` | Vendor catalogue and orders |
| Vendor | `vendor2@gonirman.local` | Second vendor account |
| Customer | `customer@gonirman.local` | Shopping and procurement |

These credentials are for development only. Do not use them for production data.

### Signing in

1. Open Go Nirman.
2. Select **Sign in** from the top navigation.
3. Choose the account type.
4. Enter a name and email address.
5. Enter a password of at least four characters.
6. Select **Continue**.

The selected account type determines the dashboard opened after sign-in.

### Customer or vendor registration

Use the Sign in page to create a customer or vendor-style development session. Public API registration creates a CUSTOMER account. Do not attempt to use public registration to obtain Super Admin or Operations Manager access.

## 4. Public Website

### Home page

The home page provides:

- Material search.
- Category discovery.
- Featured products.
- Local vendor highlights.
- The Go Nirman process.
- Links to the marketplace and vendor onboarding.

Use the search field in the header or the **Explore materials** button to open the catalogue.

### Browse by material

Open **Materials** or select a category such as Cement, Steel, Bricks, Sand, Tiles, or Paint.

The catalogue can:

- Search by product name, category, or vendor.
- Filter by material category.
- Sort by featured order, price, or rating.
- Open a product for full details.
- Add a product directly to the cart.
- Add products to a local comparison shortlist.

### Product details

Open a product card or product name to view:

- Product gallery.
- Brand and specification.
- Unit and price.
- Available stock.
- Minimum order quantity.
- Vendor information.
- Delivery information.
- Related materials.

Use **Add to cart** for immediate purchase or **Compare** for a side-by-side selection.

### Vendors

Open **Vendors** to view the supplier directory.

A vendor profile includes:

- Business name.
- Location.
- Verification status.
- Rating and reviews.
- Years in business.
- Available materials.

Use **Contact vendor** or **Save vendor** from a vendor profile.

## 5. Price Comparison

1. Open the marketplace.
2. Select the comparison control on at least two products.
3. Open **Compare** from the header.
4. Review each material's price, rating, seller, stock, specifications, and units.

Only compare materials that have matching brands, grades, units, and specifications. If equivalents differ, the displayed comparison may not represent a fair like-for-like procurement decision.

In production use, landed cost should include material cost, GST, quantity, and delivery charge.

## 6. Customer Procurement

### Add materials to the cart

1. Open a product.
2. Select **Add to cart**.
3. Open the cart from the header.
4. Use plus or minus controls to change quantity.
5. Remove an item using the cross control.

The cart is retained in the browser for development sessions.

### Checkout

1. Open **Cart**.
2. Review item quantities and delivery estimates.
3. Select **Make it happen**.
4. Enter the delivery address.
5. Select UPI/online, cash on delivery, or bank transfer.
6. Select **Place your order**.

The system:

- Calculates the cart subtotal.
- Displays a development order confirmation.
- Clears the cart after a successful checkout.
- Uses the backend checkout API when available.

Payments are simulated. Do not enter real card credentials.

### Track orders

Open `/dashboard/orders` or choose **My orders** in the Customer Dashboard.

The order view displays:

- Order reference.
- Placement date.
- Destination or material summary.
- Order total.
- Current status.

Backend order states include placed, confirmed, shipped, delivered, and cancelled.

### Customer dashboard pages

The customer area is available at `/dashboard`:

- **Overview:** spending and order summary.
- **My orders:** order history.
- **Saved materials:** wishlist-style saved products.
- **Addresses:** delivery address information.
- **Account settings:** profile details.

For direct access, use `/customer/dashboard`.

## 7. Vendor Workflow

Open the vendor dashboard at:

`/vendor/dashboard`

Sign in using the vendor account type or open the route after starting a vendor development session.

### Vendor dashboard pages

- **Overview:** store and sales summary.
- **My products:** current listings and stock.
- **Orders:** incoming procurement orders.
- **Customers:** customer activity.
- **Store profile:** vendor and contact details.

### Manage products

A vendor listing should contain:

- Product name.
- Category.
- Brand.
- Description.
- Equivalent key.
- SKU or identifier.
- Grade or specification.
- Unit.
- Selling price.
- Discount price if applicable.
- Available stock.
- Minimum order quantity.
- GST percentage.
- Delivery availability.
- Estimated delivery time.
- Listing status.

Only approved vendors and approved listings should be publicly visible in the production marketplace.

### Vendor API actions

The backend supports vendor actions through:

- `POST /api/vendor/products`
- `PUT /api/vendor/products/{id}`
- `GET /api/vendor/orders`

The request body is described in [backend/README.md](./backend/README.md).

## 8. Operations Manager Workflow

Open the operations dashboard at:

`/operations`

or:

`/operations/dashboard`

Operations Manager responsibilities include:

- Reviewing order activity.
- Monitoring deliveries.
- Monitoring inventory.
- Reviewing support requests.
- Monitoring vendor activity.
- Updating permitted shipment and order records.

Operations users cannot create other administrators or change Super Admin-level platform settings.

### Fulfilment review

Backend users with operations or admin permissions can update:

- Order status.
- Shipment information.
- Payment status.
- Shipment tracking information.

The shipment status values are PENDING, IN_TRANSIT, and DELIVERED in the current backend implementation. Updates are manual records and are not a live carrier or GPS integration.

## 9. Super Admin Workflow

Open the admin dashboard at:

`/admin/dashboard`

The Super Admin can manage:

- Users.
- Vendors.
- Vendor availability.
- Categories.
- Products.
- Orders.
- Procurement.
- Shipments.
- Payments.
- Commission settings.
- Operations Managers.
- Complaints and audit records.

### Add or manage a vendor

Through the backend API:

1. Create the vendor with `POST /api/admin/vendors`.
2. Provide name, email, password, phone, business name, address, latitude, and longitude.
3. Use `/api/admin/vendors` to view vendors.
4. Disable or reactivate a vendor with `/api/admin/vendors/{id}/active`.

A disabled vendor's public catalogue is hidden and cannot be purchased.

### Manage categories

Use `POST /api/admin/categories` to create a category. Each category needs a name and description.

## 10. API and Development Tools

Use the API for integrations or manual testing.

Important route groups:

| Area | Examples |
|---|---|
| Authentication | `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me` |
| Catalogue | `GET /api/products`, `GET /api/categories`, `GET /api/vendors` |
| Comparison | `GET /api/products/{id}/compare` |
| Cart | `GET /api/cart`, `POST /api/cart/items` |
| Checkout | `POST /api/checkout` |
| Orders | `GET /api/orders`, `GET /api/orders/{id}` |
| Quotations | `POST /api/quotations`, `GET /api/quotations` |
| Notifications | `GET /api/notifications` |
| Dashboards | `/api/customer/dashboard`, `/api/vendor/dashboard`, `/api/operations/dashboard`, `/api/admin/dashboard` |

Send bearer tokens on protected requests:

```text
Authorization: Bearer <token>
```

Development tokens are random in-memory tokens. Restarting the backend invalidates all active sessions.

## 11. Data and Stock Behaviour

During checkout:

1. Stock is checked again.
2. Inventory is reserved or decremented.
3. A procurement order is created.
4. A pending payment record is created.
5. The cart is cleared.

Negative inventory is prevented.

When an eligible order is cancelled, stock is restored. Paid order refunds require an external payment/refund process.

## 12. Troubleshooting

### Frontend cannot reach the backend

1. Confirm the backend terminal is running.
2. Visit `http://localhost:8080/api/products`.
3. Confirm no firewall or proxy is blocking port 8080.
4. If needed, copy `frontend/.env.example` to `frontend/.env`.
5. Set `VITE_API_URL=http://localhost:8080/api`.
6. Restart Vite after changing environment variables.

### Port 5173 is already in use

Vite prints the alternate port. Open the displayed URL or stop the existing process that is using 5173.

### Port 8080 is already in use

Stop the existing Java process using port 8080 or update `server.port` before starting Go Nirman.

### Dashboard redirects to Sign in

The browser session has not authenticated or the development token has expired. Sign in again.

### Seeded data disappeared

The dev profile uses in-memory H2 storage. Restarting the backend recreates development data.

### Stock or order no longer appears

The development database is volatile and resets when the backend restarts.

### Payment is not processed

Payments are intentionally simulated. Do not submit real financial credentials.

## 13. Browser Support and Responsive Use

The interface supports desktop, tablet, and mobile layouts.

Recommended activities:

- Desktop: marketplace, comparison, dashboards, reports, and operations.
- Tablet: catalogue and order review.
- Mobile: search, cart, checkout, account access, and order status.

## 14. Development Limitations

Before production deployment:

- Replace development authentication with a production JWT or identity provider.
- Add persistent login and refresh token storage.
- Add HTTPS and secure cookies.
- Configure real MySQL credentials through environment variables.
- Add database migrations.
- Integrate a payment gateway and refunds.
- Integrate a carrier tracking provider.
- Complete server-side approval workflows.
- Restrict all dashboard actions by role.
- Add audit logging and data retention policies.
- Replace demo-only dashboard values with verified application metrics.
