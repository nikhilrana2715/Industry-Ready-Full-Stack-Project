# ShopVerse — System Architecture

## Overview

ShopVerse is a modern, production-grade e-commerce platform built on a **microservices architecture**. The system decomposes the traditional monolithic e-commerce application into six independently deployable services — an API Gateway and five domain-specific microservices — each owning its own data store and communicating through a combination of synchronous HTTP calls and asynchronous event-driven messaging via Redis Pub/Sub. This architectural style enables independent scaling, technology-agnostic evolution of individual services, fault isolation, and rapid feature delivery by autonomous teams. Every service is containerized with Docker, orchestrated through Kubernetes in production, and observable via structured logging and health-check endpoints.

---

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENTS                                        │
│         Browser (React SPA)  ·  Mobile App  ·  Third-Party API              │
└──────────────────────────────────┬──────────────────────────────────────────┘
                                   │  HTTPS
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                        API GATEWAY  (port 3000)                              │
│  ┌──────────┐  ┌──────────────┐  ┌────────────┐  ┌──────────────────────┐   │
│  │  Routing  │  │ Rate Limiter │  │ JWT Verify │  │ Request Aggregation  │   │
│  └──────────┘  └──────────────┘  └────────────┘  └──────────────────────┘   │
└────┬──────────────┬───────────────┬───────────────┬───────────────┬──────────┘
     │              │               │               │               │
     ▼              ▼               ▼               ▼               ▼
┌─────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌──────────────┐
│  AUTH    │  │  PRODUCT  │  │   ORDER   │  │  PAYMENT  │  │ NOTIFICATION │
│  :3001  │  │   :3002   │  │   :3003   │  │   :3004   │  │    :3005     │
└────┬────┘  └─────┬─────┘  └─────┬─────┘  └─────┬─────┘  └──────┬───────┘
     │             │              │               │               │
     ▼             ▼              ▼               ▼               ▼
┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────────────────┐
│ MongoDB │  │ MongoDB │  │ MongoDB │  │ MongoDB │  │  MongoDB / Mailgun  │
│  users  │  │products │  │ orders  │  │payments │  │   notifications     │
└─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │       REDIS (Pub/Sub)        │
                    │   Caching · Event Broker     │
                    └─────────────────────────────┘
```

---

## Service Descriptions

### 1. API Gateway

| Attribute          | Details                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| **Port**           | `3000`                                                                                     |
| **Purpose**        | Single entry point for all client requests. Routes traffic to downstream microservices, enforces cross-cutting concerns such as authentication verification, rate limiting, request logging, and response aggregation. |
| **Technology Stack** | Node.js · Express.js · http-proxy-middleware · express-rate-limit · Helmet.js · CORS       |
| **Database / Collections** | None (stateless proxy)                                                              |
| **Key Features**   | <ul><li>Dynamic route proxying to internal services</li><li>JWT token verification middleware</li><li>Global rate limiting (configurable per-route)</li><li>Request/response logging with correlation IDs</li><li>CORS policy enforcement</li><li>Health aggregation endpoint (`/health`)</li><li>Graceful error forwarding with consistent error envelope</li></ul> |

---

### 2. Auth Service

| Attribute          | Details                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| **Port**           | `3001`                                                                                     |
| **Purpose**        | Manages user identity — registration, login, password management, role-based access control, and JWT token lifecycle (issue, refresh, revoke). |
| **Technology Stack** | Node.js · Express.js · Mongoose · bcrypt · jsonwebtoken · express-validator               |
| **Database**       | MongoDB — database `shopverse_auth`                                                        |
| **Collections**    | `users`, `refresh_tokens`, `password_resets`                                               |
| **Key Features**   | <ul><li>User registration with email verification</li><li>Login with JWT access + refresh token pair</li><li>Password hashing with bcrypt (12 salt rounds)</li><li>Role-Based Access Control (`customer`, `seller`, `admin`)</li><li>Password reset via time-limited OTP</li><li>Token blacklisting on logout</li><li>Account profile CRUD</li></ul> |

---

### 3. Product Service

| Attribute          | Details                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| **Port**           | `3002`                                                                                     |
| **Purpose**        | Manages the product catalog — CRUD operations on products, categories, inventory tracking, search, filtering, and product reviews/ratings. |
| **Technology Stack** | Node.js · Express.js · Mongoose · Redis (caching) · Multer (image upload) · Sharp (image processing) |
| **Database**       | MongoDB — database `shopverse_products`                                                    |
| **Collections**    | `products`, `categories`, `reviews`                                                        |
| **Key Features**   | <ul><li>Full CRUD for products and categories</li><li>Inventory management with stock tracking</li><li>Advanced search with text indexes, filtering, sorting, pagination</li><li>Product image upload and processing</li><li>Review and rating system with aggregated scores</li><li>Redis caching for hot product data (TTL-based)</li><li>Seller-scoped product management</li></ul> |

---

### 4. Order Service

| Attribute          | Details                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| **Port**           | `3003`                                                                                     |
| **Purpose**        | Handles the full order lifecycle — cart management, order placement, status tracking, order history, and cancellation/refund initiation. |
| **Technology Stack** | Node.js · Express.js · Mongoose · Redis (Pub/Sub)                                         |
| **Database**       | MongoDB — database `shopverse_orders`                                                      |
| **Collections**    | `orders`, `carts`                                                                          |
| **Key Features**   | <ul><li>Shopping cart CRUD (add, update quantity, remove)</li><li>Order placement with inventory reservation</li><li>Order status state machine (`pending` → `confirmed` → `shipped` → `delivered` / `cancelled`)</li><li>Order history with pagination and filtering</li><li>Publishes events on order creation and status change</li><li>Automatic cart clearance post-checkout</li><li>Admin order management dashboard data</li></ul> |

---

### 5. Payment Service

| Attribute          | Details                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| **Port**           | `3004`                                                                                     |
| **Purpose**        | Processes payments, manages transactions, handles refunds, and integrates with external payment gateways (Stripe / Razorpay). |
| **Technology Stack** | Node.js · Express.js · Mongoose · Stripe SDK / Razorpay SDK · Redis (Pub/Sub)             |
| **Database**       | MongoDB — database `shopverse_payments`                                                    |
| **Collections**    | `transactions`, `refunds`                                                                  |
| **Key Features**   | <ul><li>Payment intent creation and capture</li><li>Webhook handler for gateway callbacks</li><li>Transaction recording with idempotency keys</li><li>Refund processing (full and partial)</li><li>Payment status tracking (`initiated` → `processing` → `completed` / `failed`)</li><li>Publishes `payment.success` and `payment.failed` events</li><li>PCI-DSS awareness — no raw card data stored</li></ul> |

---

### 6. Notification Service

| Attribute          | Details                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| **Port**           | `3005`                                                                                     |
| **Purpose**        | Listens to domain events and dispatches notifications to users via email, in-app messages, and (optionally) SMS/push. |
| **Technology Stack** | Node.js · Express.js · Mongoose · Nodemailer / Mailgun · Redis (Pub/Sub subscriber)       |
| **Database**       | MongoDB — database `shopverse_notifications`                                               |
| **Collections**    | `notifications`, `templates`                                                               |
| **Key Features**   | <ul><li>Event-driven — subscribes to Redis Pub/Sub channels</li><li>Email dispatch via Nodemailer (SMTP) or Mailgun API</li><li>In-app notification storage and read/unread tracking</li><li>Template-based message rendering (Handlebars)</li><li>Notification preferences per user</li><li>Retry logic for failed deliveries</li><li>Bulk notification support for admin announcements</li></ul> |

---

## Database Design

### Auth Service — `shopverse_auth`

#### `users`
```
{
  _id            : ObjectId,
  name           : String (required),
  email          : String (required, unique, indexed),
  password       : String (hashed, required),
  role           : String (enum: ['customer', 'seller', 'admin'], default: 'customer'),
  phone          : String,
  avatar         : String (URL),
  addresses      : [
    {
      street     : String,
      city       : String,
      state      : String,
      zipCode    : String,
      country    : String,
      isDefault  : Boolean
    }
  ],
  isEmailVerified: Boolean (default: false),
  isActive       : Boolean (default: true),
  createdAt      : Date,
  updatedAt      : Date
}
```

#### `refresh_tokens`
```
{
  _id       : ObjectId,
  userId    : ObjectId (ref: users),
  token     : String (indexed, unique),
  expiresAt : Date (TTL index),
  createdAt : Date
}
```

#### `password_resets`
```
{
  _id       : ObjectId,
  userId    : ObjectId (ref: users),
  otp       : String (hashed),
  expiresAt : Date (TTL index),
  used      : Boolean (default: false),
  createdAt : Date
}
```

---

### Product Service — `shopverse_products`

#### `products`
```
{
  _id          : ObjectId,
  name         : String (required, text-indexed),
  description  : String (required, text-indexed),
  price        : Number (required, min: 0),
  comparePrice : Number,
  category     : ObjectId (ref: categories),
  seller       : ObjectId (ref: users — from Auth Service),
  images       : [String] (URLs),
  stock        : Number (required, default: 0),
  sku          : String (unique),
  attributes   : Map<String, String>,
  ratings      : {
    average    : Number (default: 0),
    count      : Number (default: 0)
  },
  isActive     : Boolean (default: true),
  tags         : [String],
  createdAt    : Date,
  updatedAt    : Date
}
```

#### `categories`
```
{
  _id         : ObjectId,
  name        : String (required, unique),
  slug        : String (required, unique),
  description : String,
  parent      : ObjectId (ref: categories, nullable — supports nesting),
  image       : String (URL),
  isActive    : Boolean (default: true),
  createdAt   : Date,
  updatedAt   : Date
}
```

#### `reviews`
```
{
  _id       : ObjectId,
  product   : ObjectId (ref: products),
  user      : ObjectId (ref: users),
  rating    : Number (required, min: 1, max: 5),
  title     : String,
  comment   : String,
  isVerified: Boolean (default: false),
  createdAt : Date,
  updatedAt : Date
}
```

---

### Order Service — `shopverse_orders`

#### `orders`
```
{
  _id             : ObjectId,
  orderNumber     : String (unique, auto-generated),
  user            : ObjectId (ref: users),
  items           : [
    {
      product     : ObjectId (ref: products),
      name        : String (snapshot),
      price       : Number (snapshot),
      quantity    : Number,
      image       : String
    }
  ],
  shippingAddress : {
    street   : String,
    city     : String,
    state    : String,
    zipCode  : String,
    country  : String
  },
  status          : String (enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']),
  paymentId       : ObjectId (ref: transactions),
  paymentStatus   : String (enum: ['pending', 'completed', 'failed', 'refunded']),
  subtotal        : Number,
  tax             : Number,
  shippingCost    : Number,
  totalAmount     : Number,
  notes           : String,
  createdAt       : Date,
  updatedAt       : Date
}
```

#### `carts`
```
{
  _id       : ObjectId,
  user      : ObjectId (ref: users, unique),
  items     : [
    {
      product  : ObjectId (ref: products),
      quantity : Number (min: 1)
    }
  ],
  updatedAt : Date
}
```

---

### Payment Service — `shopverse_payments`

#### `transactions`
```
{
  _id            : ObjectId,
  orderId        : ObjectId (ref: orders),
  userId         : ObjectId (ref: users),
  amount         : Number (required),
  currency       : String (default: 'USD'),
  method         : String (enum: ['card', 'upi', 'netbanking', 'wallet', 'cod']),
  gateway        : String (enum: ['stripe', 'razorpay']),
  gatewayTxnId   : String,
  idempotencyKey : String (unique),
  status         : String (enum: ['initiated', 'processing', 'completed', 'failed', 'refunded']),
  metadata       : Object,
  createdAt      : Date,
  updatedAt      : Date
}
```

#### `refunds`
```
{
  _id              : ObjectId,
  transactionId    : ObjectId (ref: transactions),
  amount           : Number (required),
  reason           : String,
  status           : String (enum: ['pending', 'processed', 'rejected']),
  gatewayRefundId  : String,
  processedAt      : Date,
  createdAt        : Date
}
```

---

### Notification Service — `shopverse_notifications`

#### `notifications`
```
{
  _id       : ObjectId,
  userId    : ObjectId (ref: users),
  type      : String (enum: ['order', 'payment', 'promotion', 'system', 'account']),
  channel   : String (enum: ['email', 'in-app', 'sms', 'push']),
  title     : String (required),
  message   : String (required),
  data      : Object (contextual payload, e.g., orderId),
  isRead    : Boolean (default: false),
  sentAt    : Date,
  readAt    : Date,
  createdAt : Date
}
```

#### `templates`
```
{
  _id       : ObjectId,
  name      : String (unique, e.g., 'order_confirmation'),
  subject   : String,
  body      : String (Handlebars template),
  channel   : String,
  isActive  : Boolean (default: true),
  createdAt : Date,
  updatedAt : Date
}
```

---

## Event-Driven Communication

ShopVerse uses **Redis Pub/Sub** for asynchronous, loosely-coupled inter-service communication. Services publish domain events to named channels; interested services subscribe and react independently.

### Pub/Sub Channels

| Channel                      | Publisher          | Subscriber(s)               | Payload (key fields)                                     |
| ---------------------------- | ------------------ | ---------------------------- | -------------------------------------------------------- |
| `user.registered`            | Auth Service       | Notification Service         | `{ userId, email, name }`                                |
| `user.password-reset`        | Auth Service       | Notification Service         | `{ userId, email, otp }`                                 |
| `order.created`              | Order Service      | Payment, Notification        | `{ orderId, userId, totalAmount, items }`                 |
| `order.status-changed`       | Order Service      | Notification Service         | `{ orderId, userId, previousStatus, newStatus }`          |
| `order.cancelled`            | Order Service      | Payment, Product, Notification | `{ orderId, userId, items }`                            |
| `payment.success`            | Payment Service    | Order, Notification          | `{ transactionId, orderId, amount }`                      |
| `payment.failed`             | Payment Service    | Order, Notification          | `{ transactionId, orderId, reason }`                      |
| `payment.refund-processed`   | Payment Service    | Order, Notification          | `{ refundId, transactionId, orderId, amount }`            |
| `product.stock-updated`      | Product Service    | Order Service                | `{ productId, newStock }`                                 |
| `product.out-of-stock`       | Product Service    | Notification Service         | `{ productId, sellerId, productName }`                    |

### Event Flow Example — Checkout

```
Customer places order
        │
        ▼
  Order Service
  ├── Validates cart & checks inventory
  ├── Creates order (status: pending)
  └── Publishes ──► "order.created"
                         │
          ┌──────────────┴──────────────┐
          ▼                             ▼
   Payment Service              Notification Service
   ├── Creates payment intent   └── Sends order confirmation email
   ├── Processes payment
   └── Publishes ──► "payment.success"
                         │
          ┌──────────────┴──────────────┐
          ▼                             ▼
    Order Service              Notification Service
    └── Updates order           └── Sends payment receipt email
        status → confirmed
```

---

## Security Architecture

### 1. Authentication — JWT

- Access tokens are short-lived (15 minutes) and signed with RS256 or HS256 (configurable via `JWT_SECRET`).
- Refresh tokens are long-lived (7 days), stored in the database, and rotated on each use.
- The API Gateway validates the access token on every protected route before proxying to downstream services.
- Token payload includes `userId`, `email`, and `role` for downstream authorization without additional lookups.

### 2. Role-Based Access Control (RBAC)

| Role       | Permissions                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------- |
| `customer` | Browse products, manage own cart, place orders, view own orders, write reviews               |
| `seller`   | All customer permissions + manage own products, view orders containing own products          |
| `admin`    | Full access — manage users, products, orders, view analytics, system configuration           |

Authorization middleware enforces role checks:

```javascript
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden: insufficient permissions' });
  }
  next();
};
```

### 3. Rate Limiting

- Global rate limit at the API Gateway: **100 requests per 15-minute window** per IP.
- Stricter limits on sensitive endpoints:
  - `/api/auth/login` — 5 attempts per 15 minutes
  - `/api/auth/register` — 10 attempts per hour
  - `/api/auth/forgot-password` — 3 attempts per hour
- Implemented via `express-rate-limit` with Redis store for distributed deployments.

### 4. Input Validation

- All request bodies, query parameters, and URL parameters are validated using `express-validator`.
- MongoDB injection prevention via Mongoose schema enforcement and `mongo-sanitize`.
- XSS prevention via `xss-clean` middleware.

### 5. CORS

```javascript
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400 // 24 hours
};
```

### 6. Helmet.js

Helmet sets security-related HTTP headers:

- `Content-Security-Policy`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security` (HSTS)
- `X-XSS-Protection`

### 7. Password Security — bcrypt

- Passwords are hashed with **bcrypt** using a cost factor of **12 salt rounds**.
- Plain-text passwords are never stored or logged.
- Password comparison uses timing-safe comparison via `bcrypt.compare()`.

---

## Technology Decisions

| Decision                         | Choice                  | Rationale                                                                                         |
| -------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------- |
| Runtime                          | Node.js 20 LTS         | Non-blocking I/O ideal for high-concurrency API workloads; large ecosystem                        |
| Framework                        | Express.js              | Mature, minimal, extensible; large middleware ecosystem                                            |
| Database                         | MongoDB                 | Flexible document model suits varied service schemas; horizontal scaling via sharding              |
| ODM                              | Mongoose                | Schema validation, middleware hooks, query builder; reduces boilerplate                            |
| Cache / Message Broker           | Redis                   | In-memory speed for caching; native Pub/Sub for lightweight event-driven messaging                 |
| Authentication                   | JWT (jsonwebtoken)      | Stateless tokens reduce auth-service coupling; widely supported by clients                         |
| Password Hashing                 | bcrypt                  | Industry-standard adaptive hashing; resistant to brute-force and rainbow-table attacks              |
| API Gateway Pattern              | Custom Express proxy    | Fine-grained control; avoids vendor lock-in of managed gateways                                    |
| Containerization                 | Docker                  | Consistent environments across dev, staging, production; lightweight isolation                      |
| Orchestration                    | Kubernetes              | Auto-scaling, self-healing, rolling deployments; industry standard for microservices                |
| Frontend                         | React + Vite            | Fast HMR in dev; optimized production builds; component-based UI                                   |
| Styling                          | Tailwind CSS            | Utility-first; rapid UI development; small production CSS via purging                              |
| State Management                 | Redux Toolkit           | Predictable state; built-in async thunks; widely adopted in React ecosystem                        |
| Payment Gateway                  | Stripe / Razorpay       | PCI-compliant hosted checkout; extensive SDKs and webhook support                                  |
| Email                            | Nodemailer / Mailgun    | Nodemailer for dev SMTP; Mailgun for production deliverability and analytics                        |
| Validation                       | express-validator       | Declarative; chainable; integrates cleanly with Express middleware pipeline                         |
| Linting / Formatting             | ESLint + Prettier       | Consistent code style; catches common errors at development time                                   |
| Testing                          | Jest + Supertest        | Fast unit and integration testing; built-in mocking; HTTP assertion with Supertest                  |
| CI/CD                            | GitHub Actions          | Native GitHub integration; free for open-source; YAML-based pipeline configuration                  |

---

> **Document Version:** 1.0  
> **Last Updated:** June 2026  
> **Maintainer:** ShopVerse Engineering Team
