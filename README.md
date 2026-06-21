# WeatherApp

A lightweight monorepo for a weather alert admin dashboard.

## Architecture

This repository is structured as a monorepo with two main workspaces:

- `backend/` — NestJS API
- `frontend/` — React application built with Vite

### Backend

The backend is intentionally modular and easy to extend:

- `AuthModule` — handles JWT login and token validation
- `UsersModule` — manages users in an in-memory store with statuses and roles
- `WeatherModule` — runs scheduled background work using `@nestjs/schedule`

We use an in-memory database provider on purpose: it provides instant startup velocity, zero configuration overhead, and a pragmatic developer experience during early product iteration.

The `WeatherModule` is responsible for simulated weather alert processing, running on a one-minute cron schedule and focusing only on users who are `APPROVED`.

### Frontend

The frontend is built with React and Vite for fast local iteration. Key choices include:

- Tailwind CSS v4 for clean, utility-first styling
- `@tanstack/react-query` for server state management, cache invalidation, and background refresh without introducing heavy global state wrappers like Redux
- Axios for concise HTTP communication with the backend API

The UI is designed as a minimalist admin dashboard with separate sections for pending invite requests, approved users, and a public invite request form.

## Local Setup

### Backend

1. Open a terminal in `backend/`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the backend:
   ```bash
   npm run start:dev
   ```
4. The API will be available at `http://localhost:3000`

### Frontend

1. Open a terminal in `frontend/`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend:
   ```bash
   npm run dev
   ```
4. The app will be available at the local Vite URL shown in the terminal.

## Notes

- The frontend communicates with the backend at `http://localhost:3000`
- A mock admin login exists for approving pending invite requests
- The backend is intentionally simple so the entire stack can be run with minimal setup
