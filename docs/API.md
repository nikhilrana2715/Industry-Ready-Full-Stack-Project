# ShopVerse API Documentation

> **Base URL:** `http://localhost:3000/api`
> **Content-Type:** `application/json`
> **Authentication:** Bearer JWT Token

---

## Table of Contents

- [Authentication Header](#authentication-header)
- [Common Response Format](#common-response-format)
- [Error Codes](#error-codes)
- [Rate Limiting](#rate-limiting)
- [1. Authentication Endpoints (`/api/auth`)](#1-authentication-endpoints-apiauth)
  - [POST /auth/register](#post-authregister)
  - [POST /auth/login](#post-authlogin)
  - [POST /auth/refresh-token](#post-authrefresh-token)
  - [POST /auth/logout](#post-authlogout)
  - [POST /auth/forgot-password](#post-authforgot-password)
  - [PUT /auth/reset-password/:token](#put-authreset-passwordtoken)
- [2. User Endpoints (`/api/users`)](#2-user-endpoints-apiusers)
  - [GET /users/profile](#get-usersprofile)
  - [PUT /users/profile](#put-usersprofile)
  - [PUT /users/change-password](#put-userschange-password)
  - [GET /users](#get-users)
  - [GET /users/:id](#get-usersid)
  - [PUT /users/:id](#put-usersid)
  - [DELETE /users/:id](#delete-usersid)
- [3. Product Endpoints (`/api/products`)](#3-product-endpoints-apiproducts)
  - [GET /products](#get-products)
  - [GET /products/:id](#get-productsid)
  - [POST /products](#post-products)
  - [PUT /products/:id](#put-productsid)
  - [DELETE /products/:id](#delete-productsid)
  - [GET /products/search](#get-productssearch)
  - [GET /products/featured](#get-productsfeatured)
  - [GET /products/category/:categoryId](#get-productscategorycategoryid)
- [4. Category Endpoints (`/api/categories`)](#4-category-endpoints-apicategories)
  - [GET /categories](#get-categories)
  - [GET /categories/:id](#get-categoriesid)
  - [POST /categories](#post-categories)
  - [PUT /categories/:id](#put-categoriesid)
  - [DELETE /categories/:id](#delete-categoriesid)
- [5. Review Endpoints (`/api/products/:productId/reviews`)](#5-review-endpoints-apiproductsproductidreviews)
  - [GET /products/:productId/reviews](#get-productsproductidreviews)
  - [POST /products/:productId/reviews](#post-productsproductidreviews)
  - [PUT /products/:productId/reviews/:reviewId](#put-productsproductidreviewsreviewid)
  - [DELETE /products/:productId/reviews/:reviewId](#delete-productsproductidreviewsreviewid)
- [6. Order Endpoints (`/api/orders`)](#6-order-endpoints-apiorders)
  - [POST /orders](#post-orders)
  - [GET /orders/my-orders](#get-ordersmy-orders)
  - [GET /orders/:id](#get-ordersid)
  - [PUT /orders/:id/status](#put-ordersidstatus)
  - [PUT /orders/:id/cancel](#put-ordersidcancel)
- [7. Payment Endpoints (`/api/payments`)](#7-payment-endpoints-apipayments)
  - [POST /payments/process](#post-paymentsprocess)
  - [GET /payments/:id](#get-paymentsid)
  - [GET /payments/order/:orderId](#get-paymentsorderorderid)
  - [GET /payments/my-payments](#get-paymentsmy-payments)
  - [POST /payments/:id/refund](#post-paymentsidrefund)
- [8. Notification Endpoints (`/api/notifications`)](#8-notification-endpoints-apinotifications)
  - [GET /notifications](#get-notifications)
  - [GET /notifications/unread-count](#get-notificationsunread-count)
  - [PUT /notifications/:id/read](#put-notificationsidread)
  - [PUT /notifications/mark-all-read](#put-notificationsmark-all-read)

---

## Authentication Header

All authenticated endpoints require a valid JWT token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

Tokens are obtained via the [Login](#post-authlogin) or [Register](#post-authregister) endpoints. Access tokens expire after a set duration; use the [Refresh Token](#post-authrefresh-token) endpoint to obtain a new one.

---

## Common Response Format

### Success Response

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... }
}
```

### Error Response

```json
{
  "success": false,
  "message": "Error description",
  "error": {
    "code": "ERROR_CODE",
    "details": "Additional error details"
  }
}
```

### Paginated Response

```json
{
  "success": true,
  "message": "Records fetched successfully",
  "data": [ ... ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 48,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

## Error Codes

| HTTP Status | Error Code               | Description                                        |
| ----------- | ------------------------ | -------------------------------------------------- |
| `400`       | `VALIDATION_ERROR`       | Request body or query parameters failed validation  |
| `400`       | `BAD_REQUEST`            | Malformed request or invalid input                  |
| `401`       | `UNAUTHORIZED`           | Missing or invalid authentication token             |
| `401`       | `TOKEN_EXPIRED`          | JWT access token has expired                        |
| `401`       | `INVALID_CREDENTIALS`    | Email or password is incorrect                      |
| `403`       | `FORBIDDEN`              | Authenticated user lacks required permissions       |
| `403`       | `ACCESS_DENIED`          | Admin-only resource accessed by non-admin           |
| `404`       | `NOT_FOUND`              | Requested resource does not exist                   |
| `404`       | `USER_NOT_FOUND`         | User with the specified ID was not found            |
| `404`       | `PRODUCT_NOT_FOUND`      | Product with the specified ID was not found         |
| `404`       | `ORDER_NOT_FOUND`        | Order with the specified ID was not found           |
| `404`       | `CATEGORY_NOT_FOUND`     | Category with the specified ID was not found        |
| `409`       | `DUPLICATE_ENTRY`        | Resource already exists (e.g., duplicate email)     |
| `409`       | `ALREADY_REVIEWED`       | User has already reviewed this product              |
| `422`       | `UNPROCESSABLE_ENTITY`   | Request understood but semantically invalid         |
| `429`       | `RATE_LIMIT_EXCEEDED`    | Too many requests — rate limit hit                  |
| `500`       | `INTERNAL_SERVER_ERROR`  | Unexpected server error                             |
| `503`       | `SERVICE_UNAVAILABLE`    | Server temporarily unavailable                      |

---

## Rate Limiting

The API enforces rate limits to ensure fair usage and system stability.

| Scope                    | Limit                  | Window     |
| ------------------------ | ---------------------- | ---------- |
| Authenticated endpoints  | **100 requests**       | 15 minutes |
| General / Public endpoints | **200 requests**     | 15 minutes |

Rate limit headers are included in every response:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1717420800
```

When the rate limit is exceeded, the API responds with:

```json
// 429 Too Many Requests
{
  "success": false,
  "message": "Too many requests, please try again later",
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "retryAfter": 893
  }
}
```

---

## 1. Authentication Endpoints (`/api/auth`)

### POST `/auth/register`

Register a new user account.

| Field      | Required | Notes                |
| ---------- | -------- | -------------------- |
| **Auth**   | No       | Public endpoint      |

**Request Body:**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecureP@ss123",
  "phone": "+911234567890"
}
```

| Field      | Type     | Required | Description                     |
| ---------- | -------- | -------- | ------------------------------- |
| `name`     | `string` | Yes      | Full name (2–50 characters)      |
| `email`    | `string` | Yes      | Valid email address              |
| `password` | `string` | Yes      | Min 8 chars, 1 uppercase, 1 number, 1 special char |
| `phone`    | `string` | No       | Phone number with country code   |

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "665a1f2e8c9b4a001e8d7f12",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+911234567890",
      "role": "customer",
      "avatar": null,
      "isActive": true,
      "createdAt": "2026-06-03T12:00:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses:**

| Status | Condition                     |
| ------ | ----------------------------- |
| `400`  | Validation error (missing/invalid fields) |
| `409`  | Email already registered       |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecureP@ss123",
    "phone": "+911234567890"
  }'
```

---

### POST `/auth/login`

Authenticate a user and receive JWT tokens.

| Field      | Required | Notes                |
| ---------- | -------- | -------------------- |
| **Auth**   | No       | Public endpoint      |

**Request Body:**

```json
{
  "email": "john@example.com",
  "password": "SecureP@ss123"
}
```

| Field      | Type     | Required | Description          |
| ---------- | -------- | -------- | -------------------- |
| `email`    | `string` | Yes      | Registered email     |
| `password` | `string` | Yes      | Account password     |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "665a1f2e8c9b4a001e8d7f12",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "customer",
      "avatar": null,
      "isActive": true
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `400`  | Missing email or password        |
| `401`  | Invalid email or password        |
| `403`  | Account deactivated              |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecureP@ss123"
  }'
```

---

### POST `/auth/refresh-token`

Obtain a new access token using a valid refresh token.

| Field      | Required | Notes                |
| ---------- | -------- | -------------------- |
| **Auth**   | No       | Uses refresh token   |

**Request Body:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

| Field          | Type     | Required | Description                    |
| -------------- | -------- | -------- | ------------------------------ |
| `refreshToken` | `string` | Yes      | Valid refresh token from login  |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `400`  | Missing refresh token            |
| `401`  | Invalid or expired refresh token |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/auth/refresh-token \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }'
```

---

### POST `/auth/logout`

Invalidate the current user's session and refresh token.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `401`  | Missing or invalid access token  |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### POST `/auth/forgot-password`

Send a password reset email to the user's registered address.

| Field      | Required | Notes                |
| ---------- | -------- | -------------------- |
| **Auth**   | No       | Public endpoint      |

**Request Body:**

```json
{
  "email": "john@example.com"
}
```

| Field   | Type     | Required | Description               |
| ------- | -------- | -------- | ------------------------- |
| `email` | `string` | Yes      | Registered email address  |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Password reset email sent successfully"
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `400`  | Missing email field              |
| `404`  | No account found with this email |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com"
  }'
```

---

### PUT `/auth/reset-password/:token`

Reset the user's password using the token received via email.

| Field      | Required | Notes                |
| ---------- | -------- | -------------------- |
| **Auth**   | No       | Uses reset token from URL |

**URL Parameters:**

| Param   | Type     | Description                          |
| ------- | -------- | ------------------------------------ |
| `token` | `string` | Password reset token from email link |

**Request Body:**

```json
{
  "password": "NewSecureP@ss456",
  "confirmPassword": "NewSecureP@ss456"
}
```

| Field             | Type     | Required | Description                    |
| ----------------- | -------- | -------- | ------------------------------ |
| `password`        | `string` | Yes      | New password (same rules as register) |
| `confirmPassword` | `string` | Yes      | Must match `password`          |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

**Error Responses:**

| Status | Condition                              |
| ------ | -------------------------------------- |
| `400`  | Passwords do not match or fail validation |
| `400`  | Reset token is invalid or expired       |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/auth/reset-password/abc123resettoken \
  -H "Content-Type: application/json" \
  -d '{
    "password": "NewSecureP@ss456",
    "confirmPassword": "NewSecureP@ss456"
  }'
```

---

## 2. User Endpoints (`/api/users`)

### GET `/users/profile`

Retrieve the authenticated user's profile.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Profile fetched successfully",
  "data": {
    "_id": "665a1f2e8c9b4a001e8d7f12",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+911234567890",
    "role": "customer",
    "avatar": "https://res.cloudinary.com/shopverse/image/upload/v1/avatars/john.jpg",
    "isActive": true,
    "createdAt": "2026-06-03T12:00:00.000Z",
    "updatedAt": "2026-06-03T12:30:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### PUT `/users/profile`

Update the authenticated user's profile.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:**

```json
{
  "name": "John Updated",
  "email": "john.updated@example.com",
  "phone": "+919876543210",
  "avatar": "https://res.cloudinary.com/shopverse/image/upload/v1/avatars/john-new.jpg"
}
```

| Field    | Type     | Required | Description                  |
| -------- | -------- | -------- | ---------------------------- |
| `name`   | `string` | No       | Updated full name            |
| `email`  | `string` | No       | Updated email address        |
| `phone`  | `string` | No       | Updated phone number         |
| `avatar` | `string` | No       | URL to avatar image          |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "_id": "665a1f2e8c9b4a001e8d7f12",
    "name": "John Updated",
    "email": "john.updated@example.com",
    "phone": "+919876543210",
    "role": "customer",
    "avatar": "https://res.cloudinary.com/shopverse/image/upload/v1/avatars/john-new.jpg",
    "isActive": true,
    "updatedAt": "2026-06-03T13:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `400`  | Validation error                 |
| `401`  | Missing or invalid token         |
| `409`  | Email already in use by another user |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Updated",
    "phone": "+919876543210"
  }'
```

---

### PUT `/users/change-password`

Change the authenticated user's password.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:**

```json
{
  "currentPassword": "SecureP@ss123",
  "newPassword": "EvenMoreSecure@456",
  "confirmPassword": "EvenMoreSecure@456"
}
```

| Field             | Type     | Required | Description                         |
| ----------------- | -------- | -------- | ----------------------------------- |
| `currentPassword` | `string` | Yes      | Current account password            |
| `newPassword`     | `string` | Yes      | New password (same rules as register) |
| `confirmPassword` | `string` | Yes      | Must match `newPassword`            |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

**Error Responses:**

| Status | Condition                                  |
| ------ | ------------------------------------------ |
| `400`  | Validation error or passwords don't match  |
| `401`  | Current password is incorrect              |
| `401`  | Missing or invalid token                   |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/users/change-password \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "SecureP@ss123",
    "newPassword": "EvenMoreSecure@456",
    "confirmPassword": "EvenMoreSecure@456"
  }'
```

---

### GET `/users`

List all users. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**Query Parameters:**

| Param    | Type     | Default | Description                              |
| -------- | -------- | ------- | ---------------------------------------- |
| `page`   | `number` | `1`     | Page number                              |
| `limit`  | `number` | `10`    | Items per page (max 100)                 |
| `role`   | `string` | —       | Filter by role: `customer` or `admin`    |
| `search` | `string` | —       | Search by name or email                  |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Users fetched successfully",
  "data": [
    {
      "_id": "665a1f2e8c9b4a001e8d7f12",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+911234567890",
      "role": "customer",
      "isActive": true,
      "createdAt": "2026-06-03T12:00:00.000Z"
    },
    {
      "_id": "665a1f2e8c9b4a001e8d7f13",
      "name": "Jane Admin",
      "email": "jane@example.com",
      "phone": "+919876543210",
      "role": "admin",
      "isActive": true,
      "createdAt": "2026-06-01T08:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalItems": 25,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |
| `403`  | User is not an admin     |

**curl Example:**

```bash
curl -X GET "http://localhost:3000/api/users?page=1&limit=10&role=customer&search=john" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### GET `/users/:id`

Get a specific user by ID. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | User ID      |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "User fetched successfully",
  "data": {
    "_id": "665a1f2e8c9b4a001e8d7f12",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+911234567890",
    "role": "customer",
    "avatar": null,
    "isActive": true,
    "createdAt": "2026-06-03T12:00:00.000Z",
    "updatedAt": "2026-06-03T12:30:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                  |
| ------ | -------------------------- |
| `401`  | Missing or invalid token   |
| `403`  | User is not an admin       |
| `404`  | User not found             |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/users/665a1f2e8c9b4a001e8d7f12 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### PUT `/users/:id`

Update a user's details. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | User ID      |

**Request Body:**

```json
{
  "name": "John Updated",
  "email": "john.new@example.com",
  "role": "admin",
  "isActive": false
}
```

| Field      | Type      | Required | Description                        |
| ---------- | --------- | -------- | ---------------------------------- |
| `name`     | `string`  | No       | Updated name                       |
| `email`    | `string`  | No       | Updated email                      |
| `role`     | `string`  | No       | `customer` or `admin`              |
| `isActive` | `boolean` | No       | Activate or deactivate the account |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "User updated successfully",
  "data": {
    "_id": "665a1f2e8c9b4a001e8d7f12",
    "name": "John Updated",
    "email": "john.new@example.com",
    "role": "admin",
    "isActive": false,
    "updatedAt": "2026-06-03T14:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `400`  | Validation error                 |
| `401`  | Missing or invalid token         |
| `403`  | User is not an admin             |
| `404`  | User not found                   |
| `409`  | Email already in use             |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/users/665a1f2e8c9b4a001e8d7f12 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "role": "admin",
    "isActive": true
  }'
```

---

### DELETE `/users/:id`

Delete a user account. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | User ID      |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `401`  | Missing or invalid token         |
| `403`  | User is not an admin             |
| `403`  | Cannot delete your own account   |
| `404`  | User not found                   |

**curl Example:**

```bash
curl -X DELETE http://localhost:3000/api/users/665a1f2e8c9b4a001e8d7f12 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 3. Product Endpoints (`/api/products`)

### GET `/products`

List all products with optional filtering, sorting, and pagination. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**Query Parameters:**

| Param      | Type     | Default   | Description                                    |
| ---------- | -------- | --------- | ---------------------------------------------- |
| `page`     | `number` | `1`       | Page number                                    |
| `limit`    | `number` | `10`      | Items per page (max 100)                       |
| `sort`     | `string` | `createdAt` | Sort field: `price`, `name`, `createdAt`, `rating` |
| `order`    | `string` | `desc`    | Sort order: `asc` or `desc`                    |
| `minPrice` | `number` | —         | Minimum price filter                           |
| `maxPrice` | `number` | —         | Maximum price filter                           |
| `category` | `string` | —         | Category ID to filter by                       |
| `brand`    | `string` | —         | Brand name to filter by                        |
| `search`   | `string` | —         | Search in product name and description         |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Products fetched successfully",
  "data": [
    {
      "_id": "665b2a3f9d0e5b002f1a8c34",
      "name": "Wireless Bluetooth Headphones",
      "description": "Premium noise-cancelling headphones with 30-hour battery life.",
      "price": 2999.00,
      "compareAtPrice": 4999.00,
      "category": {
        "_id": "665b2a3f9d0e5b002f1a8c01",
        "name": "Electronics"
      },
      "brand": "SoundMax",
      "images": [
        "https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg",
        "https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-2.jpg"
      ],
      "stock": 150,
      "rating": 4.5,
      "numReviews": 42,
      "featured": true,
      "createdAt": "2026-06-01T10:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 12,
    "totalItems": 115,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Error Responses:**

| Status | Condition           |
| ------ | ------------------- |
| `400`  | Invalid query params |

**curl Example:**

```bash
curl -X GET "http://localhost:3000/api/products?page=1&limit=10&sort=price&order=asc&minPrice=500&maxPrice=5000&category=665b2a3f9d0e5b002f1a8c01&brand=SoundMax"
```

---

### GET `/products/:id`

Get detailed information for a single product. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Product ID   |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Product fetched successfully",
  "data": {
    "_id": "665b2a3f9d0e5b002f1a8c34",
    "name": "Wireless Bluetooth Headphones",
    "description": "Premium noise-cancelling headphones with 30-hour battery life.",
    "price": 2999.00,
    "compareAtPrice": 4999.00,
    "category": {
      "_id": "665b2a3f9d0e5b002f1a8c01",
      "name": "Electronics"
    },
    "brand": "SoundMax",
    "images": [
      "https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg",
      "https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-2.jpg"
    ],
    "stock": 150,
    "rating": 4.5,
    "numReviews": 42,
    "featured": true,
    "specifications": {
      "Battery Life": "30 hours",
      "Connectivity": "Bluetooth 5.3",
      "Weight": "250g",
      "Driver Size": "40mm"
    },
    "createdAt": "2026-06-01T10:00:00.000Z",
    "updatedAt": "2026-06-02T15:30:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition        |
| ------ | ---------------- |
| `404`  | Product not found |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/products/665b2a3f9d0e5b002f1a8c34
```

---

### POST `/products`

Create a new product. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**Request Body:**

```json
{
  "name": "Wireless Bluetooth Headphones",
  "description": "Premium noise-cancelling headphones with 30-hour battery life.",
  "price": 2999.00,
  "compareAtPrice": 4999.00,
  "category": "665b2a3f9d0e5b002f1a8c01",
  "brand": "SoundMax",
  "images": [
    "https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg",
    "https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-2.jpg"
  ],
  "stock": 150,
  "featured": true,
  "specifications": {
    "Battery Life": "30 hours",
    "Connectivity": "Bluetooth 5.3",
    "Weight": "250g"
  }
}
```

| Field            | Type       | Required | Description                                      |
| ---------------- | ---------- | -------- | ------------------------------------------------ |
| `name`           | `string`   | Yes      | Product name (3–200 characters)                   |
| `description`    | `string`   | Yes      | Product description                               |
| `price`          | `number`   | Yes      | Current selling price (> 0)                       |
| `compareAtPrice` | `number`   | No       | Original price for "was/now" display              |
| `category`       | `string`   | Yes      | Category ID (must exist)                          |
| `brand`          | `string`   | No       | Brand name                                        |
| `images`         | `string[]` | Yes      | Array of image URLs (min 1)                       |
| `stock`          | `number`   | Yes      | Available stock quantity (≥ 0)                    |
| `featured`       | `boolean`  | No       | Mark as featured product (default: `false`)       |
| `specifications` | `object`   | No       | Key-value pairs of product specifications         |

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "_id": "665b2a3f9d0e5b002f1a8c34",
    "name": "Wireless Bluetooth Headphones",
    "description": "Premium noise-cancelling headphones with 30-hour battery life.",
    "price": 2999.00,
    "compareAtPrice": 4999.00,
    "category": "665b2a3f9d0e5b002f1a8c01",
    "brand": "SoundMax",
    "images": [
      "https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"
    ],
    "stock": 150,
    "rating": 0,
    "numReviews": 0,
    "featured": true,
    "specifications": {
      "Battery Life": "30 hours",
      "Connectivity": "Bluetooth 5.3",
      "Weight": "250g"
    },
    "createdAt": "2026-06-03T15:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                       |
| ------ | ------------------------------- |
| `400`  | Validation error                |
| `401`  | Missing or invalid token        |
| `403`  | User is not an admin            |
| `404`  | Category not found              |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Bluetooth Headphones",
    "description": "Premium noise-cancelling headphones with 30-hour battery life.",
    "price": 2999.00,
    "compareAtPrice": 4999.00,
    "category": "665b2a3f9d0e5b002f1a8c01",
    "brand": "SoundMax",
    "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"],
    "stock": 150,
    "featured": true,
    "specifications": { "Battery Life": "30 hours" }
  }'
```

---

### PUT `/products/:id`

Update an existing product. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Product ID   |

**Request Body:**

```json
{
  "name": "Updated Headphones Pro",
  "price": 3499.00,
  "stock": 200,
  "featured": false
}
```

> All fields from the [Create Product](#post-products) endpoint are accepted. Only provided fields will be updated.

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": {
    "_id": "665b2a3f9d0e5b002f1a8c34",
    "name": "Updated Headphones Pro",
    "price": 3499.00,
    "stock": 200,
    "featured": false,
    "updatedAt": "2026-06-03T16:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `400`  | Validation error         |
| `401`  | Missing or invalid token |
| `403`  | User is not an admin     |
| `404`  | Product not found        |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/products/665b2a3f9d0e5b002f1a8c34 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "price": 3499.00,
    "stock": 200
  }'
```

---

### DELETE `/products/:id`

Delete a product. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Product ID   |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Product deleted successfully"
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |
| `403`  | User is not an admin     |
| `404`  | Product not found        |

**curl Example:**

```bash
curl -X DELETE http://localhost:3000/api/products/665b2a3f9d0e5b002f1a8c34 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### GET `/products/search`

Full-text search across product names and descriptions. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**Query Parameters:**

| Param   | Type     | Default | Description                    |
| ------- | -------- | ------- | ------------------------------ |
| `q`     | `string` | —       | **Required.** Search query      |
| `page`  | `number` | `1`     | Page number                    |
| `limit` | `number` | `10`    | Items per page (max 100)       |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Search results fetched successfully",
  "data": [
    {
      "_id": "665b2a3f9d0e5b002f1a8c34",
      "name": "Wireless Bluetooth Headphones",
      "price": 2999.00,
      "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"],
      "rating": 4.5,
      "category": {
        "_id": "665b2a3f9d0e5b002f1a8c01",
        "name": "Electronics"
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 2,
    "totalItems": 15,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Error Responses:**

| Status | Condition              |
| ------ | ---------------------- |
| `400`  | Missing `q` parameter  |

**curl Example:**

```bash
curl -X GET "http://localhost:3000/api/products/search?q=headphones&page=1&limit=10"
```

---

### GET `/products/featured`

Get all featured products. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**Query Parameters:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Featured products fetched successfully",
  "data": [
    {
      "_id": "665b2a3f9d0e5b002f1a8c34",
      "name": "Wireless Bluetooth Headphones",
      "price": 2999.00,
      "compareAtPrice": 4999.00,
      "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"],
      "rating": 4.5,
      "numReviews": 42,
      "featured": true
    }
  ]
}
```

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/products/featured
```

---

### GET `/products/category/:categoryId`

Get all products in a specific category. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**URL Parameters:**

| Param        | Type     | Description   |
| ------------ | -------- | ------------- |
| `categoryId` | `string` | Category ID   |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Products fetched successfully",
  "data": [
    {
      "_id": "665b2a3f9d0e5b002f1a8c34",
      "name": "Wireless Bluetooth Headphones",
      "price": 2999.00,
      "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"],
      "rating": 4.5,
      "category": {
        "_id": "665b2a3f9d0e5b002f1a8c01",
        "name": "Electronics"
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalItems": 28,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Error Responses:**

| Status | Condition          |
| ------ | ------------------ |
| `404`  | Category not found |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/products/category/665b2a3f9d0e5b002f1a8c01
```

---

## 4. Category Endpoints (`/api/categories`)

### GET `/categories`

List all categories. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Categories fetched successfully",
  "data": [
    {
      "_id": "665b2a3f9d0e5b002f1a8c01",
      "name": "Electronics",
      "description": "Gadgets, devices, and accessories",
      "image": "https://res.cloudinary.com/shopverse/image/upload/v1/categories/electronics.jpg",
      "parent": null,
      "productCount": 45,
      "createdAt": "2026-05-15T08:00:00.000Z"
    },
    {
      "_id": "665b2a3f9d0e5b002f1a8c02",
      "name": "Headphones",
      "description": "All types of headphones and earbuds",
      "image": "https://res.cloudinary.com/shopverse/image/upload/v1/categories/headphones.jpg",
      "parent": "665b2a3f9d0e5b002f1a8c01",
      "productCount": 18,
      "createdAt": "2026-05-15T08:30:00.000Z"
    }
  ]
}
```

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/categories
```

---

### GET `/categories/:id`

Get a single category by ID. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**URL Parameters:**

| Param | Type     | Description   |
| ----- | -------- | ------------- |
| `id`  | `string` | Category ID   |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Category fetched successfully",
  "data": {
    "_id": "665b2a3f9d0e5b002f1a8c01",
    "name": "Electronics",
    "description": "Gadgets, devices, and accessories",
    "image": "https://res.cloudinary.com/shopverse/image/upload/v1/categories/electronics.jpg",
    "parent": null,
    "productCount": 45,
    "createdAt": "2026-05-15T08:00:00.000Z",
    "updatedAt": "2026-05-20T12:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition          |
| ------ | ------------------ |
| `404`  | Category not found |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/categories/665b2a3f9d0e5b002f1a8c01
```

---

### POST `/categories`

Create a new category. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**Request Body:**

```json
{
  "name": "Headphones",
  "description": "All types of headphones and earbuds",
  "image": "https://res.cloudinary.com/shopverse/image/upload/v1/categories/headphones.jpg",
  "parent": "665b2a3f9d0e5b002f1a8c01"
}
```

| Field         | Type     | Required | Description                          |
| ------------- | -------- | -------- | ------------------------------------ |
| `name`        | `string` | Yes      | Category name (2–100 characters)      |
| `description` | `string` | No       | Category description                  |
| `image`       | `string` | No       | URL to category image                 |
| `parent`      | `string` | No       | Parent category ID for subcategories  |

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Category created successfully",
  "data": {
    "_id": "665b2a3f9d0e5b002f1a8c02",
    "name": "Headphones",
    "description": "All types of headphones and earbuds",
    "image": "https://res.cloudinary.com/shopverse/image/upload/v1/categories/headphones.jpg",
    "parent": "665b2a3f9d0e5b002f1a8c01",
    "createdAt": "2026-06-03T15:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                           |
| ------ | ----------------------------------- |
| `400`  | Validation error                    |
| `401`  | Missing or invalid token            |
| `403`  | User is not an admin                |
| `404`  | Parent category not found           |
| `409`  | Category with this name already exists |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/categories \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Headphones",
    "description": "All types of headphones and earbuds",
    "parent": "665b2a3f9d0e5b002f1a8c01"
  }'
```

---

### PUT `/categories/:id`

Update a category. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description   |
| ----- | -------- | ------------- |
| `id`  | `string` | Category ID   |

**Request Body:**

```json
{
  "name": "Audio Equipment",
  "description": "Updated description for audio category"
}
```

> All fields from [Create Category](#post-categories) are accepted. Only provided fields will be updated.

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Category updated successfully",
  "data": {
    "_id": "665b2a3f9d0e5b002f1a8c02",
    "name": "Audio Equipment",
    "description": "Updated description for audio category",
    "updatedAt": "2026-06-03T16:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                              |
| ------ | -------------------------------------- |
| `400`  | Validation error                       |
| `401`  | Missing or invalid token               |
| `403`  | User is not an admin                   |
| `404`  | Category not found                     |
| `409`  | Category with this name already exists |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/categories/665b2a3f9d0e5b002f1a8c02 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Audio Equipment"
  }'
```

---

### DELETE `/categories/:id`

Delete a category. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description   |
| ----- | -------- | ------------- |
| `id`  | `string` | Category ID   |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Category deleted successfully"
}
```

**Error Responses:**

| Status | Condition                                    |
| ------ | -------------------------------------------- |
| `401`  | Missing or invalid token                     |
| `403`  | User is not an admin                         |
| `404`  | Category not found                           |
| `400`  | Cannot delete category with existing products |

**curl Example:**

```bash
curl -X DELETE http://localhost:3000/api/categories/665b2a3f9d0e5b002f1a8c02 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 5. Review Endpoints (`/api/products/:productId/reviews`)

### GET `/products/:productId/reviews`

Get all reviews for a product. **Public.**

| Field      | Required | Notes           |
| ---------- | -------- | --------------- |
| **Auth**   | No       | Public endpoint |

**URL Parameters:**

| Param       | Type     | Description  |
| ----------- | -------- | ------------ |
| `productId` | `string` | Product ID   |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Reviews fetched successfully",
  "data": [
    {
      "_id": "665c3b4f0e1f6c003a2b9d45",
      "user": {
        "_id": "665a1f2e8c9b4a001e8d7f12",
        "name": "John Doe",
        "avatar": "https://res.cloudinary.com/shopverse/image/upload/v1/avatars/john.jpg"
      },
      "product": "665b2a3f9d0e5b002f1a8c34",
      "rating": 5,
      "title": "Best headphones ever!",
      "comment": "Amazing sound quality and the battery lasts forever. Highly recommended!",
      "createdAt": "2026-06-02T09:00:00.000Z",
      "updatedAt": "2026-06-02T09:00:00.000Z"
    },
    {
      "_id": "665c3b4f0e1f6c003a2b9d46",
      "user": {
        "_id": "665a1f2e8c9b4a001e8d7f14",
        "name": "Sarah Wilson",
        "avatar": null
      },
      "product": "665b2a3f9d0e5b002f1a8c34",
      "rating": 4,
      "title": "Great value",
      "comment": "Good sound quality for the price. Comfortable fit.",
      "createdAt": "2026-06-01T14:30:00.000Z",
      "updatedAt": "2026-06-01T14:30:00.000Z"
    }
  ]
}
```

**Error Responses:**

| Status | Condition         |
| ------ | ----------------- |
| `404`  | Product not found |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/products/665b2a3f9d0e5b002f1a8c34/reviews
```

---

### POST `/products/:productId/reviews`

Add a review for a product. **Authenticated users only.**

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**URL Parameters:**

| Param       | Type     | Description  |
| ----------- | -------- | ------------ |
| `productId` | `string` | Product ID   |

**Request Body:**

```json
{
  "rating": 5,
  "title": "Best headphones ever!",
  "comment": "Amazing sound quality and the battery lasts forever. Highly recommended!"
}
```

| Field     | Type     | Required | Description                    |
| --------- | -------- | -------- | ------------------------------ |
| `rating`  | `number` | Yes      | Rating from 1 to 5             |
| `title`   | `string` | No       | Review title                   |
| `comment` | `string` | Yes      | Review text (10–1000 characters) |

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Review added successfully",
  "data": {
    "_id": "665c3b4f0e1f6c003a2b9d45",
    "user": "665a1f2e8c9b4a001e8d7f12",
    "product": "665b2a3f9d0e5b002f1a8c34",
    "rating": 5,
    "title": "Best headphones ever!",
    "comment": "Amazing sound quality and the battery lasts forever. Highly recommended!",
    "createdAt": "2026-06-03T15:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                               |
| ------ | --------------------------------------- |
| `400`  | Validation error (invalid rating, etc.) |
| `401`  | Missing or invalid token                |
| `404`  | Product not found                       |
| `409`  | User has already reviewed this product  |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/products/665b2a3f9d0e5b002f1a8c34/reviews \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "rating": 5,
    "title": "Best headphones ever!",
    "comment": "Amazing sound quality and the battery lasts forever. Highly recommended!"
  }'
```

---

### PUT `/products/:productId/reviews/:reviewId`

Update your own review. **Auth required (owner only).**

| Field      | Required | Notes                              |
| ---------- | -------- | ---------------------------------- |
| **Auth**   | Yes      | Bearer token required (owner only) |

**URL Parameters:**

| Param       | Type     | Description  |
| ----------- | -------- | ------------ |
| `productId` | `string` | Product ID   |
| `reviewId`  | `string` | Review ID    |

**Request Body:**

```json
{
  "rating": 4,
  "title": "Updated review title",
  "comment": "Updated comment — still great headphones but the ear cushions could be softer."
}
```

| Field     | Type     | Required | Description                    |
| --------- | -------- | -------- | ------------------------------ |
| `rating`  | `number` | No       | Updated rating (1–5)           |
| `title`   | `string` | No       | Updated review title           |
| `comment` | `string` | No       | Updated review text            |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Review updated successfully",
  "data": {
    "_id": "665c3b4f0e1f6c003a2b9d45",
    "rating": 4,
    "title": "Updated review title",
    "comment": "Updated comment — still great headphones but the ear cushions could be softer.",
    "updatedAt": "2026-06-03T16:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                      |
| ------ | ------------------------------ |
| `400`  | Validation error               |
| `401`  | Missing or invalid token       |
| `403`  | Not the review owner           |
| `404`  | Review or product not found    |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/products/665b2a3f9d0e5b002f1a8c34/reviews/665c3b4f0e1f6c003a2b9d45 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "rating": 4,
    "comment": "Updated comment — still great headphones but the ear cushions could be softer."
  }'
```

---

### DELETE `/products/:productId/reviews/:reviewId`

Delete a review. **Auth required (owner or admin).**

| Field      | Required | Notes                                   |
| ---------- | -------- | --------------------------------------- |
| **Auth**   | Yes      | Bearer token required (owner or admin)  |

**URL Parameters:**

| Param       | Type     | Description  |
| ----------- | -------- | ------------ |
| `productId` | `string` | Product ID   |
| `reviewId`  | `string` | Review ID    |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Review deleted successfully"
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `401`  | Missing or invalid token         |
| `403`  | Not the review owner or admin    |
| `404`  | Review or product not found      |

**curl Example:**

```bash
curl -X DELETE http://localhost:3000/api/products/665b2a3f9d0e5b002f1a8c34/reviews/665c3b4f0e1f6c003a2b9d45 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 6. Order Endpoints (`/api/orders`)

### POST `/orders`

Place a new order.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:**

```json
{
  "items": [
    {
      "product": "665b2a3f9d0e5b002f1a8c34",
      "quantity": 2
    },
    {
      "product": "665b2a3f9d0e5b002f1a8c35",
      "quantity": 1
    }
  ],
  "shippingAddress": {
    "street": "123 MG Road",
    "city": "Bangalore",
    "state": "Karnataka",
    "zipCode": "560001",
    "country": "India"
  },
  "paymentMethod": "credit_card"
}
```

| Field              | Type     | Required | Description                                    |
| ------------------ | -------- | -------- | ---------------------------------------------- |
| `items`            | `array`  | Yes      | Array of order items                           |
| `items[].product`  | `string` | Yes      | Product ID                                     |
| `items[].quantity` | `number` | Yes      | Quantity (≥ 1)                                 |
| `shippingAddress`  | `object` | Yes      | Shipping address object                        |
| `shippingAddress.street`   | `string` | Yes | Street address                          |
| `shippingAddress.city`     | `string` | Yes | City                                    |
| `shippingAddress.state`    | `string` | Yes | State / Province                        |
| `shippingAddress.zipCode`  | `string` | Yes | Postal / ZIP code                       |
| `shippingAddress.country`  | `string` | Yes | Country                                 |
| `paymentMethod`    | `string` | Yes      | One of: `credit_card`, `debit_card`, `upi`, `net_banking`, `wallet` |

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Order placed successfully",
  "data": {
    "_id": "665d4c5f1f2g7d004b3c0e56",
    "user": "665a1f2e8c9b4a001e8d7f12",
    "items": [
      {
        "product": {
          "_id": "665b2a3f9d0e5b002f1a8c34",
          "name": "Wireless Bluetooth Headphones",
          "price": 2999.00,
          "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"]
        },
        "quantity": 2,
        "price": 2999.00,
        "subtotal": 5998.00
      },
      {
        "product": {
          "_id": "665b2a3f9d0e5b002f1a8c35",
          "name": "USB-C Charging Cable",
          "price": 499.00,
          "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/cable-1.jpg"]
        },
        "quantity": 1,
        "price": 499.00,
        "subtotal": 499.00
      }
    ],
    "shippingAddress": {
      "street": "123 MG Road",
      "city": "Bangalore",
      "state": "Karnataka",
      "zipCode": "560001",
      "country": "India"
    },
    "paymentMethod": "credit_card",
    "totalAmount": 6497.00,
    "status": "pending",
    "createdAt": "2026-06-03T15:30:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                               |
| ------ | --------------------------------------- |
| `400`  | Validation error or empty items array   |
| `401`  | Missing or invalid token                |
| `404`  | One or more products not found          |
| `400`  | Insufficient stock for a product        |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      { "product": "665b2a3f9d0e5b002f1a8c34", "quantity": 2 },
      { "product": "665b2a3f9d0e5b002f1a8c35", "quantity": 1 }
    ],
    "shippingAddress": {
      "street": "123 MG Road",
      "city": "Bangalore",
      "state": "Karnataka",
      "zipCode": "560001",
      "country": "India"
    },
    "paymentMethod": "credit_card"
  }'
```

---

### GET `/orders/my-orders`

List the authenticated user's orders.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Query Parameters:**

| Param    | Type     | Default | Description                                          |
| -------- | -------- | ------- | ---------------------------------------------------- |
| `page`   | `number` | `1`     | Page number                                          |
| `limit`  | `number` | `10`    | Items per page (max 100)                             |
| `status` | `string` | —       | Filter by status: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded` |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Orders fetched successfully",
  "data": [
    {
      "_id": "665d4c5f1f2g7d004b3c0e56",
      "items": [
        {
          "product": {
            "_id": "665b2a3f9d0e5b002f1a8c34",
            "name": "Wireless Bluetooth Headphones",
            "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"]
          },
          "quantity": 2,
          "price": 2999.00,
          "subtotal": 5998.00
        }
      ],
      "totalAmount": 6497.00,
      "status": "confirmed",
      "paymentMethod": "credit_card",
      "createdAt": "2026-06-03T15:30:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 2,
    "totalItems": 12,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |

**curl Example:**

```bash
curl -X GET "http://localhost:3000/api/orders/my-orders?page=1&limit=10&status=confirmed" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### GET `/orders/:id`

Get a specific order by ID.

| Field      | Required | Notes                                      |
| ---------- | -------- | ------------------------------------------ |
| **Auth**   | Yes      | Bearer token required (own order or admin)  |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Order ID     |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Order fetched successfully",
  "data": {
    "_id": "665d4c5f1f2g7d004b3c0e56",
    "user": {
      "_id": "665a1f2e8c9b4a001e8d7f12",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "items": [
      {
        "product": {
          "_id": "665b2a3f9d0e5b002f1a8c34",
          "name": "Wireless Bluetooth Headphones",
          "price": 2999.00,
          "images": ["https://res.cloudinary.com/shopverse/image/upload/v1/products/headphones-1.jpg"]
        },
        "quantity": 2,
        "price": 2999.00,
        "subtotal": 5998.00
      }
    ],
    "shippingAddress": {
      "street": "123 MG Road",
      "city": "Bangalore",
      "state": "Karnataka",
      "zipCode": "560001",
      "country": "India"
    },
    "paymentMethod": "credit_card",
    "totalAmount": 6497.00,
    "status": "confirmed",
    "createdAt": "2026-06-03T15:30:00.000Z",
    "updatedAt": "2026-06-03T16:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                    |
| ------ | ---------------------------- |
| `401`  | Missing or invalid token     |
| `403`  | Order belongs to another user |
| `404`  | Order not found              |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/orders/665d4c5f1f2g7d004b3c0e56 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### PUT `/orders/:id/status`

Update an order's status. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Order ID     |

**Request Body:**

```json
{
  "status": "shipped"
}
```

| Field    | Type     | Required | Description                                                                                          |
| -------- | -------- | -------- | ---------------------------------------------------------------------------------------------------- |
| `status` | `string` | Yes      | One of: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`         |

**Status Transition Flow:**

```
pending → confirmed → processing → shipped → delivered
                                           ↘ cancelled
                                           ↘ refunded
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Order status updated successfully",
  "data": {
    "_id": "665d4c5f1f2g7d004b3c0e56",
    "status": "shipped",
    "updatedAt": "2026-06-04T10:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                          |
| ------ | ---------------------------------- |
| `400`  | Invalid status value               |
| `400`  | Invalid status transition          |
| `401`  | Missing or invalid token           |
| `403`  | User is not an admin               |
| `404`  | Order not found                    |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/orders/665d4c5f1f2g7d004b3c0e56/status \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "status": "shipped"
  }'
```

---

### PUT `/orders/:id/cancel`

Cancel an order. Only allowed if the order status is `pending` or `confirmed`.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Order ID     |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Order cancelled successfully",
  "data": {
    "_id": "665d4c5f1f2g7d004b3c0e56",
    "status": "cancelled",
    "updatedAt": "2026-06-03T17:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                                     |
| ------ | --------------------------------------------- |
| `400`  | Order cannot be cancelled (already shipped, etc.) |
| `401`  | Missing or invalid token                      |
| `403`  | Order belongs to another user                 |
| `404`  | Order not found                               |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/orders/665d4c5f1f2g7d004b3c0e56/cancel \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 7. Payment Endpoints (`/api/payments`)

### POST `/payments/process`

Process a payment for an order.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:**

```json
{
  "orderId": "665d4c5f1f2g7d004b3c0e56",
  "amount": 6497.00,
  "method": "credit_card",
  "transactionDetails": {
    "cardLast4": "4242",
    "cardBrand": "Visa",
    "transactionId": "txn_1234567890"
  }
}
```

| Field                | Type     | Required | Description                                                      |
| -------------------- | -------- | -------- | ---------------------------------------------------------------- |
| `orderId`            | `string` | Yes      | ID of the order to pay for                                       |
| `amount`             | `number` | Yes      | Payment amount (must match order total)                          |
| `method`             | `string` | Yes      | One of: `credit_card`, `debit_card`, `upi`, `net_banking`, `wallet` |
| `transactionDetails` | `object` | No       | Additional payment gateway details                               |

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Payment processed successfully",
  "data": {
    "_id": "665e5d6f2g3h8e005c4d1f67",
    "order": "665d4c5f1f2g7d004b3c0e56",
    "user": "665a1f2e8c9b4a001e8d7f12",
    "amount": 6497.00,
    "method": "credit_card",
    "status": "completed",
    "transactionDetails": {
      "cardLast4": "4242",
      "cardBrand": "Visa",
      "transactionId": "txn_1234567890"
    },
    "createdAt": "2026-06-03T15:35:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                             |
| ------ | ------------------------------------- |
| `400`  | Validation error or amount mismatch   |
| `401`  | Missing or invalid token              |
| `404`  | Order not found                       |
| `400`  | Order already paid                    |
| `403`  | Order belongs to another user         |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/payments/process \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "665d4c5f1f2g7d004b3c0e56",
    "amount": 6497.00,
    "method": "credit_card",
    "transactionDetails": {
      "cardLast4": "4242",
      "cardBrand": "Visa",
      "transactionId": "txn_1234567890"
    }
  }'
```

---

### GET `/payments/:id`

Get a payment record by ID.

| Field      | Required | Notes                                       |
| ---------- | -------- | ------------------------------------------- |
| **Auth**   | Yes      | Bearer token required (own payment or admin) |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Payment ID   |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Payment fetched successfully",
  "data": {
    "_id": "665e5d6f2g3h8e005c4d1f67",
    "order": {
      "_id": "665d4c5f1f2g7d004b3c0e56",
      "totalAmount": 6497.00,
      "status": "confirmed"
    },
    "user": "665a1f2e8c9b4a001e8d7f12",
    "amount": 6497.00,
    "method": "credit_card",
    "status": "completed",
    "transactionDetails": {
      "cardLast4": "4242",
      "cardBrand": "Visa",
      "transactionId": "txn_1234567890"
    },
    "createdAt": "2026-06-03T15:35:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                    |
| ------ | ---------------------------- |
| `401`  | Missing or invalid token     |
| `403`  | Payment belongs to another user |
| `404`  | Payment not found            |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/payments/665e5d6f2g3h8e005c4d1f67 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### GET `/payments/order/:orderId`

Get the payment record associated with a specific order.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**URL Parameters:**

| Param     | Type     | Description  |
| --------- | -------- | ------------ |
| `orderId` | `string` | Order ID     |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Payment fetched successfully",
  "data": {
    "_id": "665e5d6f2g3h8e005c4d1f67",
    "order": "665d4c5f1f2g7d004b3c0e56",
    "user": "665a1f2e8c9b4a001e8d7f12",
    "amount": 6497.00,
    "method": "credit_card",
    "status": "completed",
    "createdAt": "2026-06-03T15:35:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `401`  | Missing or invalid token         |
| `403`  | Order belongs to another user    |
| `404`  | Order or payment not found       |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/payments/order/665d4c5f1f2g7d004b3c0e56 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### GET `/payments/my-payments`

List the authenticated user's payment history.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Query Parameters:**

| Param   | Type     | Default | Description              |
| ------- | -------- | ------- | ------------------------ |
| `page`  | `number` | `1`     | Page number              |
| `limit` | `number` | `10`    | Items per page (max 100) |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Payments fetched successfully",
  "data": [
    {
      "_id": "665e5d6f2g3h8e005c4d1f67",
      "order": {
        "_id": "665d4c5f1f2g7d004b3c0e56",
        "totalAmount": 6497.00,
        "status": "confirmed"
      },
      "amount": 6497.00,
      "method": "credit_card",
      "status": "completed",
      "createdAt": "2026-06-03T15:35:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalItems": 5,
    "limit": 10,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |

**curl Example:**

```bash
curl -X GET "http://localhost:3000/api/payments/my-payments?page=1&limit=10" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### POST `/payments/:id/refund`

Initiate a refund for a payment. **Admin only.**

| Field      | Required | Notes                       |
| ---------- | -------- | --------------------------- |
| **Auth**   | Yes      | Admin role required         |

**URL Parameters:**

| Param | Type     | Description  |
| ----- | -------- | ------------ |
| `id`  | `string` | Payment ID   |

**Request Body:**

```json
{
  "reason": "Customer requested cancellation before shipment."
}
```

| Field    | Type     | Required | Description            |
| -------- | -------- | -------- | ---------------------- |
| `reason` | `string` | No       | Reason for the refund  |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Refund processed successfully",
  "data": {
    "_id": "665e5d6f2g3h8e005c4d1f67",
    "order": "665d4c5f1f2g7d004b3c0e56",
    "amount": 6497.00,
    "method": "credit_card",
    "status": "refunded",
    "refund": {
      "reason": "Customer requested cancellation before shipment.",
      "refundedAt": "2026-06-04T10:00:00.000Z",
      "refundedBy": "665a1f2e8c9b4a001e8d7f13"
    },
    "updatedAt": "2026-06-04T10:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                        |
| ------ | -------------------------------- |
| `400`  | Payment already refunded         |
| `401`  | Missing or invalid token         |
| `403`  | User is not an admin             |
| `404`  | Payment not found                |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/payments/665e5d6f2g3h8e005c4d1f67/refund \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Customer requested cancellation before shipment."
  }'
```

---

## 8. Notification Endpoints (`/api/notifications`)

### GET `/notifications`

List the authenticated user's notifications.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Query Parameters:**

| Param   | Type     | Default | Description                                               |
| ------- | -------- | ------- | --------------------------------------------------------- |
| `page`  | `number` | `1`     | Page number                                               |
| `limit` | `number` | `10`    | Items per page (max 100)                                  |
| `type`  | `string` | —       | Filter by type: `order`, `payment`, `system`, `promotion` |

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Notifications fetched successfully",
  "data": [
    {
      "_id": "665f6e7f3h4i9f006d5e2g78",
      "user": "665a1f2e8c9b4a001e8d7f12",
      "type": "order",
      "title": "Order Shipped",
      "message": "Your order #665d4c5f has been shipped and is on its way!",
      "isRead": false,
      "metadata": {
        "orderId": "665d4c5f1f2g7d004b3c0e56"
      },
      "createdAt": "2026-06-04T10:00:00.000Z"
    },
    {
      "_id": "665f6e7f3h4i9f006d5e2g79",
      "user": "665a1f2e8c9b4a001e8d7f12",
      "type": "payment",
      "title": "Payment Confirmed",
      "message": "Your payment of ₹6,497.00 has been confirmed.",
      "isRead": true,
      "metadata": {
        "paymentId": "665e5d6f2g3h8e005c4d1f67"
      },
      "createdAt": "2026-06-03T15:36:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 2,
    "totalItems": 18,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |

**curl Example:**

```bash
curl -X GET "http://localhost:3000/api/notifications?page=1&limit=10&type=order" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### GET `/notifications/unread-count`

Get the count of unread notifications.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Unread count fetched successfully",
  "data": {
    "unreadCount": 7
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |

**curl Example:**

```bash
curl -X GET http://localhost:3000/api/notifications/unread-count \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### PUT `/notifications/:id/read`

Mark a single notification as read.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**URL Parameters:**

| Param | Type     | Description       |
| ----- | -------- | ----------------- |
| `id`  | `string` | Notification ID   |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Notification marked as read",
  "data": {
    "_id": "665f6e7f3h4i9f006d5e2g78",
    "isRead": true,
    "updatedAt": "2026-06-04T11:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition                    |
| ------ | ---------------------------- |
| `401`  | Missing or invalid token     |
| `404`  | Notification not found       |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/notifications/665f6e7f3h4i9f006d5e2g78/read \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### PUT `/notifications/mark-all-read`

Mark all notifications as read for the authenticated user.

| Field      | Required | Notes                     |
| ---------- | -------- | ------------------------- |
| **Auth**   | Yes      | Bearer token required     |

**Request Body:** _None_

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "All notifications marked as read",
  "data": {
    "modifiedCount": 7
  }
}
```

**Error Responses:**

| Status | Condition                |
| ------ | ------------------------ |
| `401`  | Missing or invalid token |

**curl Example:**

```bash
curl -X PUT http://localhost:3000/api/notifications/mark-all-read \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

> **ShopVerse API v1.0** — Built with Node.js, Express, and MongoDB
