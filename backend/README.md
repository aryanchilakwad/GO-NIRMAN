# Go Nirman API

Spring Boot 3 / Java 17 construction procurement backend. From `backend`, run `mvn test` and `mvn spring-boot:run`. The default `dev` profile uses an in-memory H2 database, recreated on restart.

For MySQL, set `SPRING_PROFILES_ACTIVE=mysql`, `DB_URL` (a JDBC URL), `DB_USERNAME`, and `DB_PASSWORD`. Schema is updated automatically; use a migration tool for production. Seeding is disabled for MySQL unless `GONIRMAN_SEED=true`, and only runs against an empty user table.
With seeding disabled, an administrator must be provisioned independently before vendor onboarding; public registration never grants privileged roles.

## Development authentication

Seeded accounts: `customer@gonirman.local`, `vendor@gonirman.local`, `vendor2@gonirman.local`, `operations@gonirman.local`, and `admin@gonirman.local`. Each uses `Password@123`. Do not use these credentials outside development. Register creates a customer only.

`POST /api/auth/login` takes `{"email":"customer@gonirman.local","password":"Password@123"}`. Login and `POST /api/auth/register` return a random opaque bearer token and user. Send `Authorization: Bearer <token>` on authenticated requests. Tokens expire after 24 hours, are revoked by `POST /api/auth/logout`, and are held in memory: restart invalidates them and multiple instances do not share them. This is development authentication, not a production identity system. `GET /api/auth/me` returns the current user. CORS allows `http://localhost:5173`.

## API overview

* Public: `GET /api/categories`, `/api/products` (optional `categoryId`, `search`), `/api/products/{id}`, `/api/products/{id}/compare`, `/api/vendors`, `/api/vendors/{id}`, `/api/vendors/{id}/products`, and `/api/vendors/nearby?latitude=19.1&longitude=72.8&radiusKm=25`. Comparison matches the seller-supplied equivalent key and sorts by unit price; ensure units and specifications match before buying.
* Customer: `GET /api/cart`; `POST /api/cart/items` with `productId` and `quantity`; `PUT` or `DELETE /api/cart/items/{productId}`. `POST /api/checkout` (also `/api/procurement/checkout`) accepts `deliveryAddress` and `paymentMethod`, checks and reserves stock atomically, creates a pending payment and clears the cart. `GET /api/orders`, `GET /api/orders/{id}`, and `PATCH /api/orders/{id}/status` with `{"status":"CANCELLED"}` are customer-scoped. Cancellation restores stock; paid orders require an external refund process.
* Quotations: customer `POST /api/quotations` with `productId`, `quantity`, `notes`; `GET /api/quotations` is scoped by role. Vendor/operations/admin `PATCH /api/quotations/{id}/price` accepts `quotedPrice` (total quote price); customer `PATCH /api/quotations/{id}/decision` accepts `ACCEPTED` or `REJECTED`. A quotation does not reserve stock or automatically create an order.
* Fulfillment: operations/admin update order status (`CONFIRMED`, `SHIPPED`, `DELIVERED`, or `CANCELLED`) via `PATCH /api/orders/{id}/status`. They can `PUT /api/orders/{id}/shipment` with `carrier`, `trackingNumber`, and `status` (`PENDING`, `IN_TRANSIT`, `DELIVERED`), and `PATCH /api/orders/{id}/payment` with `status` (`PENDING`, `PAID`, `FAILED`). The order owner can read these at the same paths. These are manual records, not payment processing or carrier integrations; shipment and order states are managed separately.
* Vendor: `POST /api/vendor/products`, `PUT /api/vendor/products/{id}`, and `GET /api/vendor/orders`. Product writes use `categoryId`, `name`, `equivalentKey`, `description`, `unit`, `price`, and `stock` (currently available inventory).
* `GET /api/notifications` and `PATCH /api/notifications/{id}/read` are user-scoped. Role-specific dashboards are `/api/customer/dashboard`, `/api/vendor/dashboard`, `/api/operations/dashboard`, and `/api/admin/dashboard`. Admin can `POST /api/categories` with `name` and `description`.
* Admin can list `/api/admin/users` and `/api/admin/vendors`, onboard vendors using `POST /api/admin/vendors` with `name`, `email`, `password`, `phone`, `businessName`, `address`, `latitude`, and `longitude`, and set availability using `PATCH /api/admin/vendors/{id}/active` with `{"active":false}`. A disabled vendor's catalog is hidden and cannot be purchased.

All monetary amounts are decimal INR values. Product stock is decremented at checkout and returned on eligible cancellation. Authentication, seeded credentials, schema generation, lack of payment/refund integration, and in-memory tokens are intended for development; production requires external identity, durable token/session storage, HTTPS, migrations, and operational hardening.
