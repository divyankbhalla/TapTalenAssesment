# 🔗 URL Shortener

A production-ready full-stack URL shortener built with **React, TypeScript, Node.js, Express, PostgreSQL, and Prisma**.

The application allows authenticated users to create, manage, and track shortened URLs with configurable expiration times. It also implements a **custom Bloom Filter from scratch** to optimize short-code existence checks without relying on a third-party Bloom Filter library.

## 🚀 Live Demo

**Frontend:**
https://frontend-eta-wine-97.vercel.app/

**Backend API:**
https://taptalenassesment.onrender.com

> The application is deployed using Render, with PostgreSQL hosted on Neon.

---

## ✨ Features

### Authentication

* User registration
* User login
* JWT-based authentication
* Protected URL management APIs
* Password hashing using bcrypt
* Persistent authentication using browser local storage

### URL Shortening

* Generate unique short URLs
* Configurable URL expiration
* Expiration between **1 and 24 hours**
* Default expiration of **6 hours**
* Redirect from short URL to original URL
* Expired URLs cannot be redirected

### URL Management

Authenticated users can:

* View all their shortened URLs
* Create new shortened URLs
* Edit existing URLs
* Delete URLs
* Copy shortened URLs
* View click counts
* View expiration timestamps
* See whether a URL is active or expired

### Performance / Reliability

* Custom Bloom Filter implementation
* Database-backed uniqueness validation
* Collision handling during short-code generation
* Atomic click-count updates
* PostgreSQL database
* Prisma ORM
* Production environment configuration

### Testing

* Unit tests
* API integration tests
* Authentication tests
* Redirect tests
* Expiration tests
* Short-code generation tests
* Bloom Filter tests
* Stress testing
* Concurrency testing

---

# 🏗️ Architecture

```text
                        ┌──────────────────────┐
                        │      React App       │
                        │      TypeScript      │
                        └──────────┬───────────┘
                                   │
                                   │ HTTP / REST
                                   ▼
                        ┌──────────────────────┐
                        │    Express API       │
                        │      Node.js         │
                        └──────────┬───────────┘
                                   │
                 ┌─────────────────┼─────────────────┐
                 │                 │                 │
                 ▼                 ▼                 ▼
          ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
          │    Auth     │   │ URL Service │   │ Bloom Filter│
          │    JWT      │   │             │   │             │
          └─────────────┘   └──────┬──────┘   └─────────────┘
                                   │
                                   ▼
                         ┌────────────────────┐
                         │      Prisma        │
                         │       ORM          │
                         └─────────┬──────────┘
                                   │
                                   ▼
                         ┌────────────────────┐
                         │     PostgreSQL     │
                         │       Neon         │
                         └────────────────────┘
```

---

# 🛠️ Tech Stack

## Frontend

* React
* TypeScript
* Vite
* React Router
* Axios
* Tailwind CSS

## Backend

* Node.js
* Express
* TypeScript
* JWT
* bcrypt
* Axios
* CORS

## Database

* PostgreSQL
* Prisma ORM
* Neon PostgreSQL

## Testing

* Jest
* Supertest
* ts-jest

## Deployment

* Render
* Neon

---

# 📁 Project Structure

```text
TapTalenAssesment/
│
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   │
│   ├── scripts/
│   │   ├── stress-test.ts
│   │   └── concurrency-test.ts
│   │
│   └── src/
│       ├── config/
│       │   ├── bloom-filter.ts
│       │   └── prisma.ts
│       │
│       ├── controllers/
│       │   ├── auth.controller.ts
│       │   └── url.controller.ts
│       │
│       ├── middleware/
│       │   └── auth.middleware.ts
│       │
│       ├── routes/
│       │   ├── auth.routes.ts
│       │   └── url.routes.ts
│       │
│       ├── services/
│       │   ├── auth.service.ts
│       │   └── url.service.ts
│       │
│       ├── utils/
│       │   ├── bloom-filter.ts
│       │   ├── expiration.ts
│       │   ├── jwt.ts
│       │   └── short-code.ts
│       │
│       ├── app.ts
│       └── server.ts
│
└── frontend/
    └── src/
        ├── pages/
        ├── components/
        ├── services/
        ├── App.tsx
        └── main.tsx
```

---

# 🔐 Authentication Flow

The application uses JWT-based authentication.

```text
User
 │
 ├── Register
 │      │
 │      ▼
 │   Password hashed with bcrypt
 │      │
 │      ▼
 │   User stored in PostgreSQL
 │      │
 │      ▼
 │   JWT returned
 │
 └── Login
        │
        ▼
     Credentials validated
        │
        ▼
      JWT returned
        │
        ▼
   Stored in browser
        │
        ▼
Authorization header
        │
        ▼
Protected API
```

Protected requests use:

```http
Authorization: Bearer <token>
```

---

# 🔗 URL Shortening Flow

When a user creates a URL:

```text
Original URL
     │
     ▼
Validate request
     │
     ▼
Generate short code
     │
     ▼
Check Bloom Filter
     │
     ├── Definitely not present
     │          │
     │          ▼
     │     Save URL
     │
     └── Possibly present
                │
                ▼
          Check PostgreSQL
                │
                ├── Collision → Generate another code
                │
                └── Available → Save URL
```

---

# 🌸 Bloom Filter

The project implements a **Bloom Filter from scratch**, without using an external Bloom Filter library.

A Bloom Filter is a probabilistic data structure used for efficient membership checks.

It can answer:

> "This value definitely does not exist."

or:

> "This value might exist."

It can have **false positives**, but it does not have false negatives under normal operation.

## Why use it?

When generating a short code, we want to quickly determine whether that code may already exist.

Instead of querying PostgreSQL for every generated code:

```text
Generate code
     │
     ▼
Bloom Filter
     │
     ├── Definitely absent
     │       │
     │       ▼
     │    Save directly
     │
     └── Possibly present
             │
             ▼
        Check database
```

This reduces unnecessary database lookups during short-code generation.

## Important Design Decision

The Bloom Filter is **not treated as the source of truth**.

Because Bloom Filters can produce false positives, the database remains the final authority for uniqueness.

This prevents incorrect collision decisions.

---

# ⏱️ URL Expiration

Every shortened URL has an expiration timestamp.

Users can select:

```text
1 hour
2 hours
3 hours
...
24 hours
```

The default is:

```text
6 hours
```

Expiration is stored as an absolute timestamp in PostgreSQL.

When a short URL is accessed:

```text
Request
  │
  ▼
Find short code
  │
  ▼
Check expiration
  │
  ├── Expired → Reject request
  │
  └── Active
        │
        ▼
   Increment clicks
        │
        ▼
 Redirect to original URL
```

---

# 📊 Click Tracking

Each URL maintains a click count.

When an active shortened URL is accessed, the click counter is updated atomically in the database.

This avoids relying on application-level read-modify-write operations that could lose increments under concurrent requests.

---

# 🔌 API Endpoints

## Authentication

### Register

```http
POST /api/auth/register
```

Request:

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Login

```http
POST /api/auth/login
```

Request:

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Current User

```http
GET /api/auth/me
```

Requires authentication.

---

## URLs

### Create URL

```http
POST /api/urls
```

Requires authentication.

Request:

```json
{
  "originalUrl": "https://example.com",
  "expiresInHours": 6
}
```

### Get User URLs

```http
GET /api/urls
```

Requires authentication.

### Update URL

```http
PATCH /api/urls/:id
```

Requires authentication.

Example:

```json
{
  "originalUrl": "https://example.org",
  "expiresInHours": 12
}
```

### Delete URL

```http
DELETE /api/urls/:id
```

Requires authentication.

### Redirect

```http
GET /:shortCode
```

Example:

```text
https://taptalenassesment.onrender.com/aB92xK
```

---

# 🧪 Testing

Run the complete test suite:

```bash
npm test
```

Build the backend:

```bash
npm run build
```

Run the stress test:

```bash
npm run stress-test
```

Run the concurrency test:

```bash
npm run concurrency-test
```

The test suite covers areas including:

* Authentication
* URL creation
* URL retrieval
* URL updates
* URL deletion
* Redirect behavior
* Expiration
* Short-code generation
* Bloom Filter behavior
* API integration
* Concurrent requests

---

# 🚀 Running Locally

## Prerequisites

Make sure you have:

* Node.js
* npm
* PostgreSQL or a PostgreSQL-compatible database

---

## 1. Clone the repository

```bash
git clone https://github.com/divyankbhalla/TapTalenAssesment.git

cd TapTalenAssesment
```

---

# Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file:

```env
DATABASE_URL="your-postgresql-connection-string"
JWT_SECRET="your-jwt-secret"
PORT=5001
```

Run Prisma migrations:

```bash
npx prisma migrate deploy
```

Start development server:

```bash
npm run dev
```

The backend will run on:

```text
http://localhost:5001
```

---

# Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create `.env`:

```env
VITE_API_URL=http://localhost:5001
```

Start the development server:

```bash
npm run dev
```

The frontend will typically run on:

```text
http://localhost:5173
```

---

# 🏭 Production Build

## Backend

```bash
npm run build
```

Start the compiled application:

```bash
npm start
```

## Frontend

```bash
npm run build
```

The production files will be generated in:

```text
frontend/dist
```

---

# ☁️ Deployment

The application is deployed using Render.

## Backend

The backend is deployed as a Node.js web service.

Build command:

```bash
npm ci && npm run build
```

Start command:

```bash
npm start
```

Required environment variables:

```env
DATABASE_URL=<Neon PostgreSQL connection string>
JWT_SECRET=<production JWT secret>
PORT=<Render-provided port>
```

Database migrations are applied using:

```bash
npx prisma migrate deploy
```

## Frontend

The frontend is deployed as a static site.

Build command:

```bash
npm ci && npm run build
```

Publish directory:

```text
dist
```

Environment variable:

```env
VITE_API_URL=https://taptalenassesment.onrender.com
```

---

# 🔒 Environment Variables

Sensitive environment variables are intentionally excluded from Git.

Backend:

```env
DATABASE_URL=
JWT_SECRET=
PORT=
```

Frontend:

```env
VITE_API_URL=
```

`.env` files should never be committed to the repository.

`.env.example` files are provided as configuration templates.

---

# ⚙️ Design Decisions & Trade-offs

## Why PostgreSQL?

PostgreSQL provides:

* Strong consistency
* Unique constraints
* Transaction support
* Atomic updates
* Reliable relational data modeling

This is useful for URL ownership, uniqueness, expiration, and click tracking.

## Why Prisma?

Prisma provides:

* Type-safe database access
* Schema-driven development
* Migration management
* Good TypeScript integration

## Why a Bloom Filter?

The Bloom Filter provides a lightweight in-memory optimization for short-code existence checks.

However, it is deliberately **not used as the source of truth** because false positives are possible.

The database ultimately guarantees uniqueness.

## Why JWT?

JWT provides a stateless authentication mechanism suitable for a REST API.

The backend validates the token through authentication middleware before allowing access to protected URL-management endpoints.

## Why expiration timestamps?

Storing the exact expiration timestamp makes URL validity deterministic and avoids depending on background cleanup jobs.

Expired records can remain in the database while redirects are rejected based on the timestamp.

---

# 📈 Possible Future Improvements

The current implementation focuses on correctness, reliability, and the requirements of the assessment.

Potential future improvements include:

* Redis caching for frequently accessed short URLs
* Rate limiting
* Refresh tokens
* HTTP-only secure cookies instead of local storage
* Background cleanup of expired URLs
* Distributed Bloom Filter / shared cache
* Analytics dashboard
* IP/user-agent based analytics
* Custom aliases
* QR code generation
* Pagination for large URL lists
* CDN / edge caching
* Horizontal backend scaling
* Centralized logging and monitoring

---

# 🧠 What This Project Demonstrates

This project demonstrates practical experience with:

* Full-stack TypeScript development
* React application architecture
* REST API design
* JWT authentication
* PostgreSQL data modeling
* Prisma ORM
* Database migrations
* Probabilistic data structures
* Bloom Filter implementation
* Collision handling
* Concurrent request handling
* Atomic database operations
* Automated testing
* Stress testing
* Production configuration
* Frontend and backend deployment

---

# 📄 License

This project was created as part of a technical assessment.
