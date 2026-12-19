# Task 2: Social Media Platform

## Overview
A mini social networking application with post publishing, image attachments, like/unlike toggling, comment threads, user profile management, user search, and follow/unfollow functionality.

## Tech Stack
- **Frontend**: React.js, React Router, Lucide Icons, Vite, Modern CSS
- **Backend**: Node.js, Express.js, REST API, JWT Authentication, bcryptjs
- **Database**: MongoDB & Mongoose (with automated MongoDB Memory Server fallback)
- **Testing**: Jest & Supertest

## Features
- **User Accounts**: JWT Registration, Login, Profile creation & editing.
- **Posts & Media**: Create posts with text & image URLs; delete owned posts.
- **Interactions**: Instant like/unlike counter and nested comment system.
- **Social Graph**: Follow and unfollow developers, view follower and following lists.
- **Feeds & Discovery**: Toggle between global feed and personalized following feed; user search page.

## Installation & Running Instructions

### Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env and set a secure random value for JWT_SECRET
npm install
npm run dev
# Server runs on http://localhost:5002
```

### Environment Variables (`backend/.env`)
- `PORT` (default `5002`)
- `MONGODB_URI` (e.g., `mongodb://localhost:27017/codealpha_socialmedia`)
- `JWT_SECRET` (**required** — no hardcoded fallback; server throws if unset)

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
# App runs on http://localhost:3002
```

### Running Backend API Tests
```bash
cd backend
npm test
```
