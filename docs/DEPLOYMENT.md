# ShopVerse — Deployment Guide

This guide covers every deployment scenario for ShopVerse — from local development to production-grade Kubernetes clusters. Follow the instructions relevant to your target environment.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development Setup](#local-development-setup)
3. [Docker Compose Deployment](#docker-compose-deployment)
4. [Kubernetes Deployment](#kubernetes-deployment)
5. [Environment Variables Reference](#environment-variables-reference)
6. [Health Check Endpoints](#health-check-endpoints)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Ensure the following tools are installed and available on your `PATH` before proceeding.

| Tool       | Minimum Version | Purpose                          | Installation                                      |
| ---------- | --------------- | -------------------------------- | ------------------------------------------------- |
| **Node.js** | 20.x LTS       | JavaScript runtime               | [nodejs.org](https://nodejs.org/)                 |
| **npm**    | 10.x            | Package manager (ships with Node)| Included with Node.js                             |
| **Docker** | 24.x            | Containerization                 | [docker.com](https://docs.docker.com/get-docker/) |
| **Docker Compose** | 2.x     | Multi-container orchestration    | Included with Docker Desktop                      |
| **kubectl** | 1.28+          | Kubernetes CLI                   | [kubernetes.io](https://kubernetes.io/docs/tasks/tools/) |
| **Git**    | 2.40+           | Version control                  | [git-scm.com](https://git-scm.com/)              |
| **MongoDB** | 7.x *(local only)* | Database                     | [mongodb.com](https://www.mongodb.com/try/download/community) |
| **Redis**  | 7.x *(local only)* | Cache & message broker          | [redis.io](https://redis.io/download)             |

### Verify installations

```bash
node --version      # v20.x.x
npm --version       # 10.x.x
docker --version    # Docker version 24.x.x
docker compose version  # v2.x.x
kubectl version --client
git --version       # git version 2.40+
```

---

## Local Development Setup

### Step 1 — Clone the Repository

```bash
git clone https://github.com/your-org/shopverse.git
cd shopverse
```

### Step 2 — Start Infrastructure Services

Start MongoDB and Redis locally (or use Docker):

```bash
# Option A: Use Docker for infrastructure only
docker run -d --name shopverse-mongo -p 27017:27017 mongo:7
docker run -d --name shopverse-redis -p 6379:6379 redis:7-alpine

# Option B: Use local installations
mongod --dbpath /data/db &
redis-server &
```

### Step 3 — Configure Environment Variables

Copy the example environment file for each service and edit as needed:

```bash
# From the project root
cp server/api-gateway/.env.example   server/api-gateway/.env
cp server/auth-service/.env.example  server/auth-service/.env
cp server/product-service/.env.example server/product-service/.env
cp server/order-service/.env.example server/order-service/.env
cp server/payment-service/.env.example server/payment-service/.env
cp server/notification-service/.env.example server/notification-service/.env
```

> **Tip:** For local development, the defaults in `.env.example` should work out of the box with the Docker infrastructure commands above.

### Step 4 — Install Dependencies

```bash
# Install dependencies for all services
cd server/api-gateway       && npm install && cd ../..
cd server/auth-service      && npm install && cd ../..
cd server/product-service   && npm install && cd ../..
cd server/order-service     && npm install && cd ../..
cd server/payment-service   && npm install && cd ../..
cd server/notification-service && npm install && cd ../..

# Install frontend dependencies
cd client && npm install && cd ..
```

Or use the root-level script if available:

```bash
npm run install:all
```

### Step 5 — Seed the Database (Optional)

```bash
cd server/auth-service && npm run seed
cd ../product-service && npm run seed
```

This creates a default admin user (`admin@shopverse.com` / `Admin@123`) and sample product data.

### Step 6 — Start All Services

Open separate terminal windows/tabs for each service, or use a process manager:

```bash
# Terminal 1 — API Gateway
cd server/api-gateway && npm run dev

# Terminal 2 — Auth Service
cd server/auth-service && npm run dev

# Terminal 3 — Product Service
cd server/product-service && npm run dev

# Terminal 4 — Order Service
cd server/order-service && npm run dev

# Terminal 5 — Payment Service
cd server/payment-service && npm run dev

# Terminal 6 — Notification Service
cd server/notification-service && npm run dev

# Terminal 7 — Frontend
cd client && npm run dev
```

Or use the concurrent start script:

```bash
# From project root
npm run dev
```

### Step 7 — Verify

- **API Gateway:** [http://localhost:3000/health](http://localhost:3000/health)
- **Frontend:** [http://localhost:5173](http://localhost:5173)

---

## Docker Compose Deployment

Docker Compose builds and runs all services, MongoDB, and Redis in isolated containers with a single command.

### Build and Start

```bash
# Build all images and start containers in detached mode
docker compose up -d --build

# View logs
docker compose logs -f

# View logs for a specific service
docker compose logs -f api-gateway
```

### Stop and Clean Up

```bash
# Stop all containers
docker compose down

# Stop and remove volumes (WARNING: deletes all data)
docker compose down -v

# Rebuild a single service
docker compose up -d --build auth-service
```

### Useful Commands

```bash
# List running containers
docker compose ps

# Execute a command inside a container
docker compose exec auth-service sh

# Restart a specific service
docker compose restart product-service

# Scale a service (e.g., 3 instances of product-service)
docker compose up -d --scale product-service=3

# View resource usage
docker compose top
```

### Production Build with Compose

```bash
# Use the production override file
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

---

## Kubernetes Deployment

### Step 1 — Build and Push Docker Images

```bash
# Set your container registry
export REGISTRY=your-registry.azurecr.io   # or gcr.io, docker.io, etc.

# Build and tag images
docker build -t $REGISTRY/shopverse-gateway:latest     ./server/api-gateway
docker build -t $REGISTRY/shopverse-auth:latest        ./server/auth-service
docker build -t $REGISTRY/shopverse-product:latest     ./server/product-service
docker build -t $REGISTRY/shopverse-order:latest       ./server/order-service
docker build -t $REGISTRY/shopverse-payment:latest     ./server/payment-service
docker build -t $REGISTRY/shopverse-notification:latest ./server/notification-service
docker build -t $REGISTRY/shopverse-client:latest      ./client

# Push images
docker push $REGISTRY/shopverse-gateway:latest
docker push $REGISTRY/shopverse-auth:latest
docker push $REGISTRY/shopverse-product:latest
docker push $REGISTRY/shopverse-order:latest
docker push $REGISTRY/shopverse-payment:latest
docker push $REGISTRY/shopverse-notification:latest
docker push $REGISTRY/shopverse-client:latest
```

### Step 2 — Create Namespace

```bash
kubectl create namespace shopverse
kubectl config set-context --current --namespace=shopverse
```

### Step 3 — Create Secrets

```bash
kubectl create secret generic shopverse-secrets \
  --from-literal=JWT_SECRET='your-super-secret-jwt-key-change-in-production' \
  --from-literal=MONGO_URI='mongodb://mongo-service:27017' \
  --from-literal=REDIS_URL='redis://redis-service:6379' \
  --from-literal=STRIPE_SECRET_KEY='sk_live_...' \
  --from-literal=MAILGUN_API_KEY='key-...' \
  -n shopverse
```

### Step 4 — Deploy Infrastructure

```bash
# Deploy MongoDB
kubectl apply -f k8s/mongodb-statefulset.yaml

# Deploy Redis
kubectl apply -f k8s/redis-deployment.yaml
```

### Step 5 — Deploy Application Services

```bash
# Deploy all microservices
kubectl apply -f k8s/api-gateway.yaml
kubectl apply -f k8s/auth-service.yaml
kubectl apply -f k8s/product-service.yaml
kubectl apply -f k8s/order-service.yaml
kubectl apply -f k8s/payment-service.yaml
kubectl apply -f k8s/notification-service.yaml
kubectl apply -f k8s/client.yaml

# Or deploy everything at once
kubectl apply -f k8s/
```

### Step 6 — Deploy Ingress

```bash
# Install NGINX Ingress Controller (if not already installed)
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/cloud/deploy.yaml

# Apply ingress rules
kubectl apply -f k8s/ingress.yaml
```

### Step 7 — Verify Deployment

```bash
# Check all pods are running
kubectl get pods -n shopverse

# Check services
kubectl get svc -n shopverse

# Check ingress
kubectl get ingress -n shopverse

# View logs for a specific pod
kubectl logs -f deployment/api-gateway -n shopverse

# Describe a pod for debugging
kubectl describe pod <pod-name> -n shopverse
```

### Scaling

```bash
# Scale a deployment
kubectl scale deployment product-service --replicas=3 -n shopverse

# Enable Horizontal Pod Autoscaler
kubectl autoscale deployment product-service \
  --cpu-percent=70 \
  --min=2 \
  --max=10 \
  -n shopverse
```

### Rolling Updates

```bash
# Update an image
kubectl set image deployment/auth-service \
  auth-service=$REGISTRY/shopverse-auth:v2.0.0 \
  -n shopverse

# Monitor rollout
kubectl rollout status deployment/auth-service -n shopverse

# Rollback if needed
kubectl rollout undo deployment/auth-service -n shopverse
```

---

## Environment Variables Reference

### Shared Variables (All Services)

| Variable         | Description                          | Default               | Required |
| ---------------- | ------------------------------------ | --------------------- | -------- |
| `NODE_ENV`       | Runtime environment                  | `development`         | No       |
| `MONGO_URI`      | MongoDB connection string            | `mongodb://localhost:27017` | Yes |
| `REDIS_URL`      | Redis connection string              | `redis://localhost:6379` | Yes   |
| `LOG_LEVEL`      | Logging verbosity                    | `info`                | No       |

### API Gateway (port 3000)

| Variable              | Description                        | Default                    | Required |
| --------------------- | ---------------------------------- | -------------------------- | -------- |
| `PORT`                | Gateway listening port             | `3000`                     | No       |
| `JWT_SECRET`          | Secret for JWT verification        | —                          | Yes      |
| `RATE_LIMIT_WINDOW`   | Rate limit window (ms)             | `900000` (15 min)          | No       |
| `RATE_LIMIT_MAX`      | Max requests per window            | `100`                      | No       |
| `ALLOWED_ORIGINS`     | CORS allowed origins (comma-sep)   | `http://localhost:5173`    | No       |
| `AUTH_SERVICE_URL`    | Auth service base URL              | `http://localhost:3001`    | No       |
| `PRODUCT_SERVICE_URL` | Product service base URL           | `http://localhost:3002`    | No       |
| `ORDER_SERVICE_URL`   | Order service base URL             | `http://localhost:3003`    | No       |
| `PAYMENT_SERVICE_URL` | Payment service base URL           | `http://localhost:3004`    | No       |
| `NOTIFICATION_SERVICE_URL` | Notification service base URL | `http://localhost:3005`    | No       |

### Auth Service (port 3001)

| Variable               | Description                        | Default             | Required |
| ---------------------- | ---------------------------------- | ------------------- | -------- |
| `PORT`                 | Service listening port             | `3001`              | No       |
| `JWT_SECRET`           | Secret for signing JWTs            | —                   | Yes      |
| `JWT_EXPIRES_IN`       | Access token TTL                   | `15m`               | No       |
| `JWT_REFRESH_EXPIRES`  | Refresh token TTL                  | `7d`                | No       |
| `BCRYPT_SALT_ROUNDS`   | bcrypt cost factor                 | `12`                | No       |

### Product Service (port 3002)

| Variable              | Description                        | Default             | Required |
| --------------------- | ---------------------------------- | ------------------- | -------- |
| `PORT`                | Service listening port             | `3002`              | No       |
| `UPLOAD_DIR`          | Image upload directory             | `./uploads`         | No       |
| `MAX_FILE_SIZE`       | Max upload size (bytes)            | `5242880` (5 MB)    | No       |
| `CACHE_TTL`           | Redis cache TTL (seconds)          | `3600`              | No       |

### Order Service (port 3003)

| Variable              | Description                        | Default             | Required |
| --------------------- | ---------------------------------- | ------------------- | -------- |
| `PORT`                | Service listening port             | `3003`              | No       |
| `PRODUCT_SERVICE_URL` | Product service URL (inventory)    | `http://localhost:3002` | No   |

### Payment Service (port 3004)

| Variable               | Description                        | Default             | Required |
| ---------------------- | ---------------------------------- | ------------------- | -------- |
| `PORT`                 | Service listening port             | `3004`              | No       |
| `STRIPE_SECRET_KEY`    | Stripe API secret key              | —                   | Yes*     |
| `STRIPE_WEBHOOK_SECRET`| Stripe webhook signing secret      | —                   | Yes*     |
| `RAZORPAY_KEY_ID`      | Razorpay Key ID                    | —                   | Yes*     |
| `RAZORPAY_KEY_SECRET`  | Razorpay Key Secret                | —                   | Yes*     |
| `PAYMENT_GATEWAY`      | Active gateway (`stripe`/`razorpay`)| `stripe`           | No       |

> \* Required based on the active `PAYMENT_GATEWAY`.

### Notification Service (port 3005)

| Variable              | Description                        | Default             | Required |
| --------------------- | ---------------------------------- | ------------------- | -------- |
| `PORT`                | Service listening port             | `3005`              | No       |
| `SMTP_HOST`           | SMTP server hostname               | `smtp.mailtrap.io`  | No       |
| `SMTP_PORT`           | SMTP server port                   | `587`               | No       |
| `SMTP_USER`           | SMTP username                      | —                   | Yes      |
| `SMTP_PASS`           | SMTP password                      | —                   | Yes      |
| `EMAIL_FROM`          | Default sender email               | `noreply@shopverse.com` | No   |
| `MAILGUN_API_KEY`     | Mailgun API key (production)       | —                   | No       |
| `MAILGUN_DOMAIN`      | Mailgun sending domain             | —                   | No       |

### Frontend Client

| Variable              | Description                        | Default                    | Required |
| --------------------- | ---------------------------------- | -------------------------- | -------- |
| `VITE_API_BASE_URL`   | API Gateway base URL               | `http://localhost:3000/api` | No      |
| `VITE_STRIPE_PK`      | Stripe publishable key             | —                          | Yes*     |
| `VITE_RAZORPAY_KEY`   | Razorpay key ID                    | —                          | Yes*     |

---

## Health Check Endpoints

Every service exposes a `/health` endpoint returning a `200 OK` response with service status. The API Gateway aggregates all service health statuses.

| Service              | Endpoint                              | Expected Response                              |
| -------------------- | ------------------------------------- | ---------------------------------------------- |
| API Gateway          | `GET http://localhost:3000/health`     | `{ "status": "ok", "service": "api-gateway", "uptime": "...", "services": {...} }` |
| Auth Service         | `GET http://localhost:3001/health`     | `{ "status": "ok", "service": "auth-service", "uptime": "...", "database": "connected" }` |
| Product Service      | `GET http://localhost:3002/health`     | `{ "status": "ok", "service": "product-service", "uptime": "...", "database": "connected", "cache": "connected" }` |
| Order Service        | `GET http://localhost:3003/health`     | `{ "status": "ok", "service": "order-service", "uptime": "...", "database": "connected" }` |
| Payment Service      | `GET http://localhost:3004/health`     | `{ "status": "ok", "service": "payment-service", "uptime": "...", "database": "connected" }` |
| Notification Service | `GET http://localhost:3005/health`     | `{ "status": "ok", "service": "notification-service", "uptime": "...", "database": "connected", "redis": "connected" }` |

### Health Check Usage

```bash
# Quick check all services
curl -s http://localhost:3000/health | jq .

# Docker Compose health check (built into docker-compose.yml)
# healthcheck:
#   test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
#   interval: 30s
#   timeout: 10s
#   retries: 3
#   start_period: 40s

# Kubernetes liveness/readiness probes (built into deployment manifests)
# livenessProbe:
#   httpGet:
#     path: /health
#     port: 3000
#   initialDelaySeconds: 30
#   periodSeconds: 10
# readinessProbe:
#   httpGet:
#     path: /health
#     port: 3000
#   initialDelaySeconds: 5
#   periodSeconds: 5
```

---

## Troubleshooting

### Common Issues

#### 1. `ECONNREFUSED` — Cannot Connect to MongoDB

**Symptoms:** Services crash on startup with `MongooseServerSelectionError`.

**Solutions:**
```bash
# Check if MongoDB is running
docker ps | grep mongo
# or
mongosh --eval "db.adminCommand('ping')"

# If using Docker, ensure the container is running
docker start shopverse-mongo

# Verify the MONGO_URI in your .env matches the running instance
echo $MONGO_URI
```

---

#### 2. `ECONNREFUSED` — Cannot Connect to Redis

**Symptoms:** Services log Redis connection errors; Pub/Sub events are not delivered.

**Solutions:**
```bash
# Check if Redis is running
docker ps | grep redis
# or
redis-cli ping   # Expected: PONG

# Restart Redis container
docker start shopverse-redis

# Verify REDIS_URL
echo $REDIS_URL
```

---

#### 3. Port Already in Use — `EADDRINUSE`

**Symptoms:** `Error: listen EADDRINUSE :::3001`

**Solutions:**
```bash
# Find the process using the port (Linux/macOS)
lsof -i :3001
kill -9 <PID>

# Find the process using the port (Windows)
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Or change the port in the .env file
PORT=3011
```

---

#### 4. JWT Authentication Failures

**Symptoms:** `401 Unauthorized` on all protected routes.

**Solutions:**
- Ensure `JWT_SECRET` is **identical** across the API Gateway and Auth Service.
- Check that the token has not expired (default: 15 minutes).
- Verify the `Authorization` header format: `Bearer <token>`.
- If using refresh tokens, ensure the refresh endpoint is called before the access token expires.

---

#### 5. Docker Compose — Services Start Before MongoDB Is Ready

**Symptoms:** Services crash-loop because MongoDB hasn't finished initializing.

**Solutions:**
```yaml
# Ensure depends_on with health check in docker-compose.yml
services:
  auth-service:
    depends_on:
      mongo:
        condition: service_healthy
```

Alternatively, implement retry logic in your database connection code (Mongoose `connectWithRetry`).

---

#### 6. Kubernetes — Pods in CrashLoopBackOff

**Symptoms:** `kubectl get pods` shows `CrashLoopBackOff`.

**Solutions:**
```bash
# Check pod logs
kubectl logs <pod-name> -n shopverse --previous

# Check events
kubectl describe pod <pod-name> -n shopverse

# Common causes:
# 1. Missing secrets — ensure kubectl create secret was run
# 2. Wrong image tag — verify the image exists in the registry
# 3. Insufficient resources — check resource requests/limits
# 4. Database not reachable — verify network policies and service DNS
```

---

#### 7. CORS Errors in Browser Console

**Symptoms:** `Access to XMLHttpRequest has been blocked by CORS policy`

**Solutions:**
- Verify `ALLOWED_ORIGINS` in the API Gateway `.env` includes your frontend URL.
- Ensure the frontend is making requests to the API Gateway (port 3000), not directly to microservices.
- Check that `credentials: true` is set if using cookies/auth headers.

---

#### 8. Payment Webhook Not Received

**Symptoms:** Payments complete on Stripe/Razorpay dashboard but order status doesn't update.

**Solutions:**
```bash
# For local development, use Stripe CLI to forward webhooks
stripe listen --forward-to localhost:3004/api/payments/webhook

# Verify the webhook secret matches
echo $STRIPE_WEBHOOK_SECRET

# Check payment service logs
docker compose logs -f payment-service
```

---

#### 9. Email Notifications Not Sending

**Symptoms:** Events fire but no emails are received.

**Solutions:**
- Verify SMTP credentials in Notification Service `.env`.
- For development, use [Mailtrap](https://mailtrap.io/) or [Ethereal](https://ethereal.email/) as a test inbox.
- Check Notification Service logs for SMTP error codes.
- Verify the Notification Service is subscribed to Redis Pub/Sub channels (check Redis `PUBSUB CHANNELS`).

---

#### 10. Slow Performance / High Latency

**Solutions:**
```bash
# Check MongoDB indexes
mongosh shopverse_products --eval "db.products.getIndexes()"

# Verify Redis caching is working
redis-cli INFO stats | grep hits

# Check for N+1 queries in service logs
# Enable MongoDB query profiling
mongosh --eval "db.setProfilingLevel(1, { slowms: 100 })"

# Monitor container resources
docker stats
```

---

> **Document Version:** 1.0  
> **Last Updated:** June 2026  
> **Maintainer:** ShopVerse Engineering Team
