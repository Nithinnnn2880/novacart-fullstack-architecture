# NovaCart — 6-Layer Full-Stack Architecture

A production-style e-commerce web application built **one architectural layer at a time**:

1. **Layer 1 — Frontend (Client-Side)** (`apps/web`): Next.js + React UI & rendering, browser state management (carts, UI toggles, login status), and typed HTTP API Client (`GET`, `POST`, `PUT`, `DELETE`).
2. **Layer 2 — Edge & Traffic Layer** *(upcoming)*: DNS config, CDN caching, SSL/TLS termination, Load Balancer / Reverse Proxy, and WAF.
3. **Layer 3 — API Gateway & Middleware** *(upcoming)*: Gateway routing, rate limiting, AuthN (JWT/cookies), AuthZ (RBAC), and input validation/sanitization.
4. **Layer 4 — Backend (Application Layer)** *(upcoming)*: Application server & business logic, REST + WebSockets, message queues/event bus, and background workers.
5. **Layer 5 — Data & Storage Layer** *(upcoming)*: Primary database, in-memory cache, object storage, and full-text search engine.
6. **Layer 6 — Observability & DevOps** *(upcoming)*: Structured logging, monitoring & alerting, CI/CD pipelines, and Docker/Kubernetes orchestration.

## Running Layer 1 (Frontend)

```bash
cd apps/web
npm install
npm run dev
```

Open `http://localhost:3000`.
