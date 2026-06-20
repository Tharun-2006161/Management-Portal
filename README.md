# Grant Management Portal

## Overview
A secure, multi-user grant management platform built with **Node.js**, **Express**, and **PostgreSQL**. The system supports three distinct roles — **ADMIN**, **GRANTOR**, and **GRANTEE** — each with specific permissions enforced through Role-Based Access Control (RBAC). Users can authenticate via email/password or Google OAuth 2.0, and all interactions are secured with JSON Web Tokens (JWT).

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Docker Compose                          │
│                                                             │
│  ┌─────────────┐   ┌──────────────┐   ┌─────────────────┐  │
│  │   App (API)  │──▶│  PostgreSQL  │   │   Redis Cache   │  │
│  │  Node.js     │   │   Database   │   │   Session/Cache │  │
│  │  Express     │   │              │   │                 │  │
│  └─────────────┘   └──────────────┘   └─────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Tech Stack
| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 18 |
| Framework | Express.js 4 |
| Database | PostgreSQL 16 |
| ORM | Prisma 5 |
| Cache | Redis 7 |
| Auth | JWT + Google OAuth 2.0 (Passport.js) |
| Validation | Joi |
| Security | Helmet, CORS, express-rate-limit |
| Testing | Jest + Supertest |
| Containerization | Docker + Docker Compose |

### MVC Architecture
```
src/
├── app.js                    # Express app entry point
├── config/
│   ├── db.js                 # Prisma client singleton
│   ├── passport.js           # Google OAuth strategy
│   └── redis.js              # Redis client & connection
├── controllers/              # Handle HTTP requests/responses
│   ├── auth.controller.js
│   ├── grant.controller.js
│   ├── application.controller.js
│   └── user.controller.js
├── services/                 # Business logic layer
│   ├── auth.service.js
│   ├── grant.service.js
│   ├── application.service.js
│   └── user.service.js
├── middlewares/
│   └── auth.middleware.js    # JWT authentication & RBAC authorization
├── routes/                   # API route definitions
│   ├── auth.route.js
│   ├── grant.route.js
│   ├── application.route.js
│   └── user.route.js
├── validations/              # Request body validation schemas
│   ├── auth.validation.js
│   ├── grant.validation.js
│   └── application.validation.js
└── tests/                    # Jest test suites
    ├── integration/          # API endpoint tests
    ├── middlewares/          # Middleware unit tests
    └── services/             # Service layer unit tests
```

## Quick Start with Docker

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/) installed.

### Run the Application
```bash
# Clone the repository
git clone <repository-url>
cd grant-management-portal

# Start all services (app + PostgreSQL + Redis)
docker compose up --build
```

This single command will:
1. Build the application Docker image (multi-stage build).
2. Start PostgreSQL and Redis with health checks.
3. Wait for database and cache to be healthy.
4. Run Prisma migrations to create the database schema.
5. Seed the database with default roles (ADMIN, GRANTOR, GRANTEE) and an admin user.
6. Start the API server on port **3000**.

### Default Admin Credentials
| Field | Value |
|-------|-------|
| Email | `admin@example.com` |
| Password | `Admin@123` |

## Local Development (Without Docker)

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your PostgreSQL and Redis connection details

# Run database migrations
npx prisma migrate dev

# Seed the database
npm run seed

# Start the development server (with auto-reload)
npm run dev
```

## Environment Variables

All configuration is externalized via environment variables. See `.env.example` for the full list:

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/grant_db?schema=public` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | Secret key for signing JWTs | `your-secret-key` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `1h` |
| `OAUTH_CLIENT_ID` | Google OAuth Client ID | `your-client-id` |
| `OAUTH_CLIENT_SECRET` | Google OAuth Client Secret | `your-client-secret` |
| `OAUTH_CALLBACK_URL` | OAuth callback URL | `http://localhost:3000/api/auth/google/callback` |
| `ADMIN_EMAIL` | Default admin email for seeding | `admin@example.com` |
| `ADMIN_PASSWORD` | Default admin password for seeding | `Admin@123` |

## API Endpoints

### Authentication
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/api/auth/register` | Register with email/password | Public |
| `POST` | `/api/auth/login` | Login, returns JWT | Public |
| `GET` | `/api/auth/google` | Initiate Google OAuth flow | Public |
| `GET` | `/api/auth/google/callback` | OAuth callback (returns JWT) | Public |

### Grants
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/api/grants` | Create a grant | GRANTOR |
| `GET` | `/api/grants` | List all grants | ADMIN, GRANTOR, GRANTEE |
| `GET` | `/api/grants/:id` | Get a specific grant | ADMIN, GRANTOR, GRANTEE |
| `PUT` | `/api/grants/:id` | Update a grant | GRANTOR (owner only) |
| `DELETE` | `/api/grants/:id` | Delete a grant | GRANTOR (owner) or ADMIN |

### Applications
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/api/grants/:grantId/apply` | Submit application | GRANTEE |
| `GET` | `/api/grants/:grantId/applications` | View applications for a grant | GRANTOR (owner only) |
| `GET` | `/api/applications/:id` | View a specific application | Grantee (submitter) or Grantor (grant owner) |

### Administration
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/api/users/:userId/roles` | Assign a role to a user | ADMIN |

### Postman Collection
Import the included `Postman_Collection.json` file into Postman to test all endpoints interactively.

## RBAC Flow

1. **Authentication**: The `authenticate()` middleware extracts and verifies the JWT from the `Authorization: Bearer <token>` header.
2. **Authorization**: The `authorize(...roles)` middleware checks if the decoded user has at least one of the required roles.
3. **Response Codes**:
   - `401 Unauthorized` — Missing or invalid JWT.
   - `403 Forbidden` — Valid JWT but insufficient role permissions.

### Role Permissions Matrix
| Action | ADMIN | GRANTOR | GRANTEE |
|--------|:-----:|:-------:|:-------:|
| Assign roles | ✅ | ❌ | ❌ |
| Create grant | ❌ | ✅ | ❌ |
| Update own grant | ❌ | ✅ | ❌ |
| Delete any grant | ✅ | Own only | ❌ |
| View grants | ✅ | ✅ | ✅ |
| Apply for grant | ❌ | ❌ | ✅ |
| View applications | ❌ | Own grants | Own apps |

## Database Schema

```
┌──────────┐     ┌────────────┐     ┌──────────┐
│  users   │────▶│ user_roles │◀────│  roles   │
│          │     │            │     │          │
│ id (PK)  │     │ user_id(FK)│     │ id (PK)  │
│ name     │     │ role_id(FK)│     │ name     │
│ email    │     └────────────┘     └──────────┘
│ pass_hash│
│ oauth_*  │     ┌──────────────┐
│          │────▶│    grants     │
└──────────┘     │              │
      │          │ id (PK)      │
      │          │ title        │
      │          │ description  │
      │          │ amount       │
      │          │ grantor_id(FK)│
      │          └──────┬───────┘
      │                 │
      │          ┌──────▼───────┐
      └─────────▶│ applications │
                 │              │
                 │ id (PK)      │
                 │ grant_id(FK) │
                 │ grantee_id(FK)│
                 │ proposal     │
                 │ status       │
                 └──────────────┘
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage report
npm run test:coverage
```

The test suite includes:
- **Unit Tests**: Service layer logic (auth, grants, applications, users)
- **Integration Tests**: API endpoint behavior via Supertest
- **Middleware Tests**: JWT verification and RBAC enforcement

Coverage reports are generated in the `coverage/` directory.

## OAuth 2.0 Configuration

To set up Google OAuth:
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project and enable the **Google+ API** (or People API).
3. Under **Credentials**, create an **OAuth 2.0 Client ID** (Web Application).
4. Add `http://localhost:3000/api/auth/google/callback` as an authorized redirect URI.
5. Copy the **Client ID** and **Client Secret** into your `.env` file.

## License
This project was developed as an academic assignment for the Partnr Backend Development course.
