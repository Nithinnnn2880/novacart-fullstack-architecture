# NovaCart — 6-Layer Full-Stack Architecture

A production-style e-commerce web application built **one architectural layer at a time**:

1. **Layer 1 — Frontend (Client-Side)** (`apps/web`): Next.js + React UI & rendering, browser state management (carts, UI toggles, login status), and typed HTTP API Client (`GET`, `POST`, `PUT`, `DELETE`).
2. **Layer 2 — Edge & Traffic Layer** (`services/edge`): DNS zone resolution (`novacart.local`, `cdn.novacart.local`), in-memory CDN static asset caching (`X-Edge-Cache`, `ETag`), SSL/TLS termination (HTTPS `:8443`), round-robin Load Balancer & Reverse Proxy with failover, WAF (SQLi/XSS/LFI/bot blocking), and Nginx reference config.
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
