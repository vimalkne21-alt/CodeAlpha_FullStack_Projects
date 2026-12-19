# Task 4: Real-Time Communication App

## Overview
A real-time video conferencing, screen sharing, file sharing, and collaborative whiteboard application powered by WebRTC, Socket.IO, Node.js, Express, and React.

## Tech Stack
- **Frontend**: React.js, React Router, HTML5 Canvas, WebRTC API (`RTCPeerConnection`, `getDisplayMedia`), Socket.IO Client, Lucide Icons, Vite, Modern CSS
- **Backend**: Node.js, Express.js, Socket.IO WebRTC Signaling Server, REST API, JWT Authentication, Multer file upload
- **Database**: MongoDB & Mongoose (with automated MongoDB Memory Server fallback)
- **Testing**: Jest & Supertest

## Features
- **Meeting Room Management**: Create meeting rooms with title and optional passcode, join using 9-character room IDs.
- **WebRTC Video Calls**: Multi-user peer-to-peer video streams with camera toggle and microphone mute controls.
- **Screen Sharing**: Live browser screen capture sharing via WebRTC display media APIs.
- **Collaborative Whiteboard**: Synchronized real-time drawing canvas with color palette, brush size adjustment, and instant clear.
- **Secure File Sharing**: Real-time file upload, file type security filtering, size restrictions (10MB limit), and instant room distribution.

## Installation & Running Instructions

### Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env and set a secure random value for JWT_SECRET
npm install
npm run dev
# WebRTC Signaling Server runs on http://localhost:5004
```

### Environment Variables
- `backend/.env`:
  - `PORT` (default `5004`)
  - `MONGODB_URI` (e.g., `mongodb://localhost:27017/codealpha_realtimecomm`)
  - `JWT_SECRET` (**required** — no hardcoded fallback; server throws if unset)
- `frontend/.env` (optional):
  - `VITE_SOCKET_URL` (defaults to `http://localhost:5004` in development)
  - `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` (optional TURN server credentials for WebRTC across strict NATs)

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
# Application runs on http://localhost:3004
```

### Running Backend API Tests
```bash
cd backend
npm test
```
