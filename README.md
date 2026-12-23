# Go Nirman

A full-stack construction materials marketplace built with React, TypeScript, Vite, Spring Boot 3, and Java 17.

## Applications

- `frontend/`: React marketplace and role dashboards
- `backend/`: Spring Boot REST API with H2 development data

## Start the application

### Frontend

```powershell
Set-Location C:\Users\Admin\Desktop\GoNirman\frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Backend

```powershell
Set-Location C:\Users\Admin\Desktop\GoNirman\backend
$env:SPRING_PROFILES_ACTIVE="dev"
.\mvnw.cmd spring-boot:run
```

The API is available at `http://localhost:8080/api`.

## Demo accounts

All development accounts use `Password@123`:

- `admin@gonirman.local`
- `operations@gonirman.local`
- `vendor@gonirman.local`
- `vendor2@gonirman.local`
- `customer@gonirman.local`

These accounts and authentication are for development only.

## MySQL

Set environment variables and activate the MySQL profile:

```powershell
$env:SPRING_PROFILES_ACTIVE="mysql"
$env:DB_URL="jdbc:mysql://localhost:3306/go_nirman"
$env:DB_USERNAME="go_nirman"
$env:DB_PASSWORD="change-me"
Set-Location C:\Users\Admin\Desktop\GoNirman\backend
.\mvnw.cmd spring-boot:run
```

Create the database with `CREATE DATABASE go_nirman CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`.

See [backend/README.md](./backend/README.md) for API details and role permissions.

## User documentation

See [USER_MANUAL.md](./USER_MANUAL.md) for step-by-step instructions for customers, vendors, operations managers, administrators, and development accounts.
