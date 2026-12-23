# Go Nirman

A responsive construction-materials marketplace built with React, TypeScript, Vite, Tailwind CSS, and React Router.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.

## Backend connection

The centralized Axios client uses `http://localhost:8080/api` by default. Set `VITE_API_URL` in a local `.env` file to point at another API base URL. The frontend requests `/products`, `/vendors`, and `/orders`; curated demo catalogue data is used when catalogue endpoints are unavailable, and checkout displays a demo confirmation if the order endpoint is unavailable.

## Main routes

- `/` — landing page
- `/marketplace`, `/category/:slug`, `/product/:id` — materials catalogue and product details
- `/vendors`, `/vendor/:id` — supplier directory and profiles
- `/compare`, `/cart`, `/checkout` — comparison and purchase flow
- `/auth`, `/dashboard/*` — sign-in and customer workspace
- `/vendor/dashboard/*`, `/admin/*`, `/operations/*` — vendor, administration, and operations workspaces
