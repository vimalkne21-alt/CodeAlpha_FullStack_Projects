# Task 1: Simple E-Commerce Store

## Overview
A full-stack, responsive E-Commerce application with product management, category filtering, search, shopping cart, stock validation, checkout order flow, real-time inventory updates, user authentication (JWT), order history, and an Admin dashboard.

## Tech Stack
- **Frontend**: React.js, React Router, Lucide Icons, Vite, Modern CSS
- **Backend**: Node.js, Express.js, REST API, JWT Authentication, bcryptjs
- **Database**: MongoDB & Mongoose (with automated MongoDB Memory Server fallback for instant standalone execution)
- **Testing**: Jest & Supertest

## Features
- **User Authentication**: Secure JWT register/login with role-based access control (User / Admin).
- **Product Catalog**: Live search, category filtering, sorting (price, rating, newest).
- **Product Details**: Detailed view with stock indicator and quantity selector.
- **Cart & Checkout**: Interactive shopping cart, quantity management, stock validation, shipping address form, and simulated instant card checkout.
- **Inventory Management**: Product stock is automatically deducted upon successful order completion.
- **Admin Panel**: Create, update, and delete products (Admin role required).
- **Order History**: User profile dashboard tracking recent orders and statuses.

## Installation & Running Instructions

### Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env and set secure random values for JWT_SECRET and ADMIN_REGISTRATION_KEY
npm install
npm run dev
# Server will start on http://localhost:5001
```

### Environment Variables (`backend/.env`)
- `PORT` (default `5001`)
- `MONGODB_URI` (e.g., `mongodb://localhost:27017/codealpha_ecommerce`)
- `JWT_SECRET` (**required** — no hardcoded fallback; server throws if unset)
- `ADMIN_REGISTRATION_KEY` (**required** for `/api/auth/register-admin`)

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
# Application will run on http://localhost:3001
```

### Running Backend API Tests
```bash
cd backend
npm test
```
