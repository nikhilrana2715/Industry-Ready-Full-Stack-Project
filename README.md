```
███████╗██╗  ██╗ ██████╗ ██████╗ ██╗   ██╗███████╗██████╗ ███████╗███████╗
██╔════╝██║  ██║██╔═══██╗██╔══██╗██║   ██║██╔════╝██╔══██╗██╔════╝██╔════╝
███████╗███████║██║   ██║██████╔╝██║   ██║█████╗  ██████╔╝███████╗█████╗
╚════██║██╔══██║██║   ██║██╔═══╝ ╚██╗ ██╔╝██╔══╝  ██╔══██╗╚════██║██╔══╝
███████║██║  ██║╚██████╔╝██║      ╚████╔╝ ███████╗██║  ██║███████║███████╗
╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝       ╚═══╝  ╚══════╝╚═╝  ╚═╝╚══════╝╚══════╝
```

<h3 align="center">Enterprise E-Commerce Microservices Platform</h3>

<p align="center">
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 20+" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License MIT" /></a>
  <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" /></a>
  <a href="https://kubernetes.io/"><img src="https://img.shields.io/badge/Kubernetes-Orchestrated-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white" alt="Kubernetes" /></a>
  <a href="https://www.mongodb.com/"><img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" /></a>
  <a href="https://redis.io/"><img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" /></a>
  <a href="https://expressjs.com/"><img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" /></a>
  <a href="#contributing"><img src="https://img.shields.io/badge/PRs-Welcome-brightgreen?style=for-the-badge" alt="PRs Welcome" /></a>
</p>

---

## 📖 Description

**ShopVerse** is an enterprise-grade, full-stack e-commerce platform built on a modern microservices architecture. Designed to handle the demands of real-world production environments, it decouples core business domains — authentication, product catalog, order management, payment processing, and notifications — into independently deployable services that communicate through a centralized API Gateway. The platform leverages industry-standard technologies including React 18 for a blazing-fast frontend, Node.js and Express.js for scalable backend services, MongoDB for flexible data persistence, and Redis for high-performance caching. With first-class Docker and Kubernetes support, comprehensive CI/CD pipelines, and a security-first design philosophy, ShopVerse provides a battle-tested foundation for building, deploying, and scaling modern e-commerce experiences.

---

## ✨ Key Features

| Feature | Description |
| :--- | :--- |
| 🏗️ **Microservices Architecture** | Independently deployable services with clear domain boundaries and loose coupling |
| 🔐 **Authentication & Authorization** | JWT-based auth with role-based access control (RBAC), refresh tokens, and secure password hashing |
| 📦 **Product Management** | Full CRUD for products with categories, search, filtering, pagination, and image uploads |
| 🛒 **Order Management** | Complete order lifecycle — cart, checkout, status tracking, and order history |
| 💳 **Payment Processing** | Secure payment integration with Stripe including webhooks and idempotent transactions |
| 🔔 **Real-time Notifications** | Event-driven notification service for order updates, promotions, and system alerts |
| 🌐 **API Gateway** | Centralized request routing, rate limiting, authentication middleware, and load balancing |
| ⚡ **Caching** | Redis-powered caching layer for frequently accessed data, sessions, and rate-limit counters |
| 🐳 **Docker Support** | Multi-stage Dockerfiles and `docker-compose` for seamless local development and deployment |
| ☸️ **Kubernetes Ready** | Production-grade Kubernetes manifests with Deployments, Services, ConfigMaps, and Secrets |
| 🔄 **CI/CD Pipeline** | Automated testing, linting, building, and deployment via GitHub Actions |
| 📱 **Responsive UI** | Mobile-first, accessible React frontend with a premium, modern design system |

---

## 🏛️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CLIENT                                     │
│                     (React 18 + Vite SPA)                               │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │  HTTPS
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          API GATEWAY                                    │
│            (Express.js — Routing, Auth, Rate Limiting)                  │
└──┬─────────┬────────┬──────────┬────────┬──────────┬────────────────────┘
   │         │        │          │        │          │
   ▼         ▼        ▼          ▼        ▼          ▼
┌──────┐ ┌───────┐ ┌──────┐ ┌───────┐ ┌──────┐ ┌──────────┐
│ Auth │ │Product│ │ Order│ │Payment│ │Notif.│ │  User    │
│ Svc  │ │ Svc   │ │ Svc  │ │  Svc  │ │ Svc  │ │  Svc     │
└──┬───┘ └──┬────┘ └──┬───┘ └──┬────┘ └──┬───┘ └────┬─────┘
   │        │         │        │         │          │
   ▼        ▼         ▼        ▼         ▼          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                                      │
│          ┌──────────────┐          ┌──────────────┐                     │
│          │   MongoDB    │          │    Redis     │                     │
│          │  (Primary DB)│          │   (Cache)    │                     │
│          └──────────────┘          └──────────────┘                     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18 | Component-based UI library |
| | Vite | Lightning-fast build tool and dev server |
| | React Router v6 | Client-side routing and navigation |
| | Axios | Promise-based HTTP client |
| | Zustand | Lightweight, scalable state management |
| **Backend** | Node.js | Server-side JavaScript runtime |
| | Express.js | Minimalist web framework for REST APIs |
| **Database** | MongoDB | NoSQL document database |
| | Mongoose | Elegant ODM for MongoDB |
| **Cache** | Redis | In-memory data store for caching and sessions |
| **Auth** | JWT (jsonwebtoken) | Stateless authentication tokens |
| | bcrypt | Secure password hashing |
| **Payments** | Stripe | PCI-compliant payment processing |
| **DevOps** | Docker | Containerization and environment isolation |
| | Kubernetes | Container orchestration and scaling |
| | GitHub Actions | CI/CD automation |
| **Testing** | Jest | JavaScript testing framework |
| | Supertest | HTTP assertion library for API testing |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 20.x
- **npm** ≥ 10.x
- **Docker** & **Docker Compose** (for containerized setup)
- **MongoDB** (local or Atlas)
- **Redis** (local or managed)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/shopverse.git
cd shopverse
```

### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install all service dependencies
npm run install:all
```

### 3. Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your configuration
# See the Environment Variables section below for details
```

### 4. Start with Docker Compose (Recommended)

```bash
# Build and start all services
docker-compose up --build

# Or run in detached mode
docker-compose up --build -d
```

### 5. Start in Development Mode (Without Docker)

#### ⚡ The 1-Command Shortcut (Recommended)
You can start all backend services and the frontend client concurrently in **one single command** inside a single terminal:
```bash
npm run dev:all
```

#### Detailed Manual Setup (Separate Terminals)
Alternatively, you can run the backend services and the frontend client separately:

#### Step A: Start the Backend Services & API Gateway
In your first terminal, run the following command from the root folder:
```bash
npm run dev
```
This concurrently launches:
- **API Gateway** on port `3000`
- **Auth Service** on port `3001`
- **Product Service** on port `3002`
- **Order Service** on port `3003`
- **Payment Service** on port `3004`
- **Notification Service** on port `3005`

#### Step B: Start the React Frontend Client
In a second terminal, run the following command from the root folder:
```bash
npm run dev:client
```
This starts the Vite development server for the React application on port `5173`.

#### Step C: Seed the Database with Demo Products (Recommended)
To populate the database with all 56 demo products and 5 categories (matching the frontend's built-in catalog), run the following command from the root folder:
```bash
npm run seed
```
This connects to your local MongoDB and seeds the collections with high-quality products across Electronics, Apparel, Accessories, Home Living, and Medicine.

The application will be available at:

| Service | URL |
| :--- | :--- |
| Frontend | `http://localhost:5173` |
| API Gateway | `http://localhost:3000` |
| Auth Service | `http://localhost:3001` |
| Product Service | `http://localhost:3002` |
| Order Service | `http://localhost:3003` |
| Payment Service | `http://localhost:3004` |
| Notification Service | `http://localhost:3005` |
| User Service | `http://localhost:3006` |

---

## 🐳 Docker Deployment

ShopVerse ships with production-ready Docker configuration:

```bash
# Build all images
docker-compose build

# Start the full stack
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Stop and remove volumes (⚠️ deletes data)
docker-compose down -v
```

Each microservice has its own optimized, multi-stage `Dockerfile` that:

- Uses `node:20-alpine` as the base image for minimal footprint
- Separates dependency installation from application code for layer caching
- Runs as a non-root user for security
- Includes health checks for orchestration readiness

---

## ☸️ Kubernetes Deployment

Production Kubernetes manifests are located in the `k8s/` directory:

```bash
# Apply all manifests
kubectl apply -f k8s/

# Verify deployments
kubectl get pods -n shopverse

# Check service status
kubectl get svc -n shopverse
```

The `k8s/` directory includes Deployments, Services, ConfigMaps, Secrets, Ingress rules, and Horizontal Pod Autoscalers for each microservice. Refer to [`k8s/README.md`](./k8s/README.md) for detailed cluster setup instructions.

---

## 📁 Project Structure

```
shopverse/
├── client/                         # React Frontend Application
│   ├── public/                     # Static assets
│   ├── src/
│   │   ├── assets/                 # Images, fonts, icons
│   │   ├── components/             # Reusable UI components
│   │   ├── hooks/                  # Custom React hooks
│   │   ├── layouts/                # Page layout wrappers
│   │   ├── pages/                  # Route-level page components
│   │   ├── services/               # API service modules (Axios)
│   │   ├── store/                  # Zustand state management
│   │   ├── styles/                 # Global CSS and design tokens
│   │   ├── utils/                  # Helper functions and constants
│   │   ├── App.jsx                 # Root application component
│   │   └── main.jsx                # Application entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/                         # Backend Microservices
│   ├── api-gateway/                # API Gateway Service
│   │   ├── src/
│   │   │   ├── middleware/         # Auth, rate-limit, proxy middleware
│   │   │   ├── routes/             # Gateway route definitions
│   │   │   ├── config/             # Gateway configuration
│   │   │   └── index.js            # Gateway entry point
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── auth-service/               # Authentication & Authorization
│   │   ├── src/
│   │   │   ├── controllers/        # Request handlers
│   │   │   ├── middleware/         # Auth middleware
│   │   │   ├── models/             # Mongoose schemas
│   │   │   ├── routes/             # Express routes
│   │   │   ├── utils/              # JWT helpers, validators
│   │   │   └── index.js
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── product-service/            # Product Catalog Management
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/
│   │   │   ├── routes/
│   │   │   ├── utils/
│   │   │   └── index.js
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── order-service/              # Order Processing
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/
│   │   │   ├── routes/
│   │   │   ├── utils/
│   │   │   └── index.js
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── payment-service/            # Payment Processing (Stripe)
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/
│   │   │   ├── routes/
│   │   │   ├── utils/
│   │   │   └── index.js
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── notification-service/       # Real-time Notifications
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/
│   │   │   ├── routes/
│   │   │   ├── templates/          # Email/notification templates
│   │   │   ├── utils/
│   │   │   └── index.js
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── user-service/               # User Profile Management
│       ├── src/
│       │   ├── controllers/
│       │   ├── models/
│       │   ├── routes/
│       │   ├── utils/
│       │   └── index.js
│       ├── Dockerfile
│       └── package.json
│
├── k8s/                            # Kubernetes Manifests
│   ├── deployments/
│   ├── services/
│   ├── configmaps/
│   ├── secrets/
│   ├── ingress/
│   └── README.md
│
├── docs/                           # Documentation
│   ├── API.md                      # API Reference
│   ├── CONTRIBUTING.md             # Contribution Guidelines
│   ├── ARCHITECTURE.md             # Architecture Deep Dive
│   └── DEPLOYMENT.md               # Deployment Guide
│
├── .github/                        # GitHub Configuration
│   └── workflows/
│       ├── ci.yml                  # Continuous Integration
│       └── cd.yml                  # Continuous Deployment
│
├── docker-compose.yml              # Docker Compose orchestration
├── docker-compose.dev.yml          # Development overrides
├── .env.example                    # Environment variable template
├── .gitignore
├── LICENSE
├── package.json                    # Root package.json (workspaces)
└── README.md                       # ← You are here
```

---

## 📚 API Documentation

Comprehensive REST API documentation is available in [`docs/API.md`](./docs/API.md). It covers:

- All endpoint specifications with request/response schemas
- Authentication flow and token management
- Error code reference
- Rate limiting policies
- Pagination and filtering conventions
- Webhook event definitions

---

## 🤝 Contributing

We welcome contributions from the community! Please read our [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md) for detailed guidelines on:

- Code of Conduct
- Development workflow and branching strategy
- Commit message conventions
- Pull request process
- Code review standards
- Testing requirements

```bash
# Fork → Clone → Branch → Code → Test → PR
git checkout -b feature/your-feature-name
npm run test
git commit -m "feat: add your feature description"
git push origin feature/your-feature-name
```

---

## 🔑 Environment Variables

Create a `.env` file in the project root using `.env.example` as a template. Below are the key variables:

| Variable | Description | Default | Required |
| :--- | :--- | :--- | :---: |
| `NODE_ENV` | Application environment | `development` | ✅ |
| `API_GATEWAY_PORT` | API Gateway listening port | `3000` | ✅ |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/shopverse` | ✅ |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` | ✅ |
| `JWT_SECRET` | Secret key for signing JWTs | — | ✅ |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens | — | ✅ |
| `JWT_EXPIRES_IN` | Access token expiry duration | `15m` | ❌ |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry duration | `7d` | ❌ |
| `STRIPE_SECRET_KEY` | Stripe API secret key | — | ✅ |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | — | ✅ |
| `CLIENT_URL` | Frontend application URL | `http://localhost:5173` | ✅ |
| `SMTP_HOST` | SMTP server for emails | — | ❌ |
| `SMTP_PORT` | SMTP server port | `587` | ❌ |
| `SMTP_USER` | SMTP authentication user | — | ❌ |
| `SMTP_PASS` | SMTP authentication password | — | ❌ |
| `RATE_LIMIT_WINDOW_MS` | Rate limiter window (ms) | `900000` | ❌ |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` | ❌ |

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](./LICENSE) file for details.

```
MIT License

Copyright (c) 2026 ShopVerse

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 🙏 Acknowledgements

- [React](https://react.dev/) — A JavaScript library for building user interfaces
- [Node.js](https://nodejs.org/) — JavaScript runtime built on Chrome's V8 engine
- [Express.js](https://expressjs.com/) — Fast, unopinionated, minimalist web framework
- [MongoDB](https://www.mongodb.com/) — The developer data platform
- [Redis](https://redis.io/) — The open-source, in-memory data store
- [Stripe](https://stripe.com/) — Payment infrastructure for the internet
- [Docker](https://www.docker.com/) — Accelerated container application development
- [Kubernetes](https://kubernetes.io/) — Production-grade container orchestration
- [Vite](https://vitejs.dev/) — Next generation frontend tooling
- [Zustand](https://zustand-demo.pmnd.rs/) — Bear necessities for state management
- [Shields.io](https://shields.io/) — Concise, consistent, and legible badges

---

<p align="center">
  Built with ❤️ by the <strong>Nikhil - ShopVerse</strong> Team
</p>
