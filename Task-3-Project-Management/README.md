# Task 3: Project Management Tool

## Overview
A collaborative project management application (similar to Trello / Asana) featuring multi-column Kanban boards (To Do, In Progress, Review, Done), task creation, priorities, due dates, team member assignment, activity logs, task comment threads, and real-time updates powered by Socket.IO.

## Tech Stack
- **Frontend**: React.js, React Router, Socket.IO Client, Lucide Icons, Vite, Modern CSS
- **Backend**: Node.js, Express.js, Socket.IO Server, REST API, JWT Authentication, bcryptjs
- **Database**: MongoDB & Mongoose (with automated MongoDB Memory Server fallback)
- **Testing**: Jest & Supertest

## Features
- **Group Projects**: Create projects and invite team members by email.
- **Kanban Board**: Drag & drop style status updates across 4 workflow stages.
- **Task Management**: Priorities (Low, Medium, High, Urgent), due dates, and assignee selection.
- **Real-Time Collaboration**: Instant Socket.IO events for task creation, movement, comments, and member invites across active clients.
- **Audit History**: Centralized activity log tracking all team actions in real time.

## Installation & Running Instructions

### Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env and set a secure random value for JWT_SECRET
npm install
npm run dev
# Server runs on http://localhost:5003
```

### Environment Variables
- `backend/.env`:
  - `PORT` (default `5003`)
  - `MONGODB_URI` (e.g., `mongodb://localhost:27017/codealpha_projectmanagement`)
  - `JWT_SECRET` (**required** — no hardcoded fallback; server throws if unset)
- `frontend/.env` (optional for non-default host):
  - `VITE_SOCKET_URL` (defaults to `http://localhost:5003` in development)

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
# Application runs on http://localhost:3003
```

### Running Backend API Tests
```bash
cd backend
npm test
```
