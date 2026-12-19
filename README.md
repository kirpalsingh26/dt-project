# Smart College Canteen

A production-quality college food ordering and canteen management platform built with React (Vite), Tailwind CSS, Motion for React, Node.js, Express, Socket.IO, and MongoDB/Mongoose.

## Features

- **Role-Based Panels**: Dedicated protected portals for **Students**, **Canteen Staff**, and **Administrators**.
- **Student Workflow**: Browse categorized menus, filter/sort dishes, manage cart (blocks unavailable items), checkout with server-calculated totals, receive unique order numbers & pickup tokens, track live progress via Socket.IO, cancel before preparation starts, and reorder past favorites.
- **Staff Kitchen Board**: Real-time 4-stage Kanban board (`Pending`, `Accepted`, `Preparing`, `Ready for Pickup`), instant incoming order notifications, rejection reasons, pickup completion, and live food availability toggles.
- **Admin Dashboard & Analytics**: Live KPIs, full CRUD for food items (with image uploads or URLs) and categories, order & payment inspection, staff account creation & role/activation controls, Recharts revenue/dish/status analytics, and persisted canteen settings.
- **Security**: `bcrypt` password hashing, JWT authentication, role-based authorization middleware, request sanitization against NoSQL injection, rate limiting on auth routes, CORS allowlist, and strict server-side price/total calculation.

## Project Structure

```
DT project/
  client/
    src/
      components/
      context/
      hooks/
      layouts/
      pages/
        admin/
        staff/
        student/
      services/
      utils/
      App.jsx
      main.jsx
  server/
    config/
    controllers/
    middleware/
    models/
    routes/
    sockets/
    utils/
    server.js
```

## Local Development Setup

### 1. Prerequisites
- Node.js 20+
- MongoDB running locally (or a MongoDB Atlas connection string)

### 2. Backend Setup

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

### 3. Frontend Setup

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Visit `http://localhost:5173`.

## Demo Credentials (Seeded via `npm run seed`)

| Role    | Email                      | Password      |
|---------|----------------------------|---------------|
| Student | `student@canteen.edu`      | `Password123!`|
| Student | `priya@canteen.edu`        | `Password123!`|
| Staff   | `staff@canteen.edu`        | `Password123!`|
| Admin   | `admin@canteen.edu`        | `Password123!`|

## Environment Variables

### Server (`server/.env`)
- `PORT` — API server port (default `5000`)
- `NODE_ENV` — `development` or `production`
- `MONGODB_URI` — MongoDB / MongoDB Atlas URI
- `JWT_SECRET` — Strong secret string for signing JWTs
- `JWT_EXPIRES_IN` — Token lifetime (e.g. `7d`)
- `CLIENT_URL` — Comma-separated allowed frontend origin(s) for CORS and Socket.IO
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — Optional SMTP credentials for password reset emails
- `PAYMENT_GATEWAY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` — Optional payment gateway keys (Online Payment is automatically enabled only when configured)

### Client (`client/.env`)
- `VITE_API_URL` — Backend REST API base URL (e.g. `https://your-api.onrender.com/api`)
- `VITE_SOCKET_URL` — Backend Socket.IO origin (e.g. `https://your-api.onrender.com`)

## Deployment Guide

1. **Database (MongoDB Atlas)**:
   - Create a cluster, allow network access, create a DB user, and copy the connection string into `MONGODB_URI`.
   - Run `npm run seed` once against your Atlas URI to create initial categories, menu items, and default accounts.
2. **Backend (Render or Railway)**:
   - Root directory: `server`
   - Build command: `npm install`
   - Start command: `npm start`
   - Configure `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production`, and `CLIENT_URL` (your Vercel URL).
3. **Frontend (Vercel)**:
   - Root directory: `client`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set `VITE_API_URL` and `VITE_SOCKET_URL` to your deployed backend URL.
   - `client/vercel.json` is included for React Router SPA rewrites.
