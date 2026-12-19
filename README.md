# CodeAlpha Full Stack Development Internship — All 4 Tasks Completed

Welcome to the main repository for the **CodeAlpha Full Stack Development Internship**. This repository contains four fully functional, production-ready, database-connected full-stack web applications built using a unified modern technology stack.

---

## Repository Structure

```
CodeAlpha_FullStack_Projects/
│
├── Task-1-Ecommerce/                    # Task 1: Simple E-Commerce Store
│   ├── frontend/                        # React.js + Vite + Modern CSS
│   ├── backend/                         # Express.js + REST API + MongoDB
│   ├── README.md
│   └── .env.example
│
├── Task-2-Social-Media/                 # Task 2: Social Media Platform
│   ├── frontend/                        # React.js + Vite + Feed Engine
│   ├── backend/                         # Express.js + Social REST API
│   ├── README.md
│   └── .env.example
│
├── Task-3-Project-Management/           # Task 3: Collaborative Project Management Tool
│   ├── frontend/                        # React.js + Kanban Board + Socket.IO Client
│   ├── backend/                         # Express.js + Socket.IO Real-time Server
│   ├── README.md
│   └── .env.example
│
├── Task-4-Real-Time-Communication/      # Task 4: WebRTC Video Conferencing App
│   ├── frontend/                        # React.js + WebRTC + HTML5 Canvas Whiteboard
│   ├── backend/                         # Express.js + WebRTC Signaling + File Uploads
│   ├── README.md
│   └── .env.example
│
├── docs/                                # Comprehensive Internship Documentation
│   ├── architecture_diagrams.md         # Mermaid architecture & sequence diagrams
│   ├── api_documentation.md             # Complete REST API reference
│   ├── testing_report.md                # Automated test execution reports
│   ├── video_demonstration_outlines.md  # Step-by-step demo video scripts
│   └── submission_checklist.md          # Final submission checklist
│
├── README.md                            # Main Repository Overview
└── .gitignore                           # Standard git exclusion rules
```

---

## Unified Technology Stack

- **Frontend**: React.js (v18), React Router (v6), Vite, Lucide React Icons, HTML5 Canvas, Modern CSS
- **Backend**: Node.js, Express.js, REST APIs, WebRTC, Socket.IO
- **Database**: MongoDB & Mongoose (with automated MongoDB Memory Server fallback for zero-configuration execution)
- **Authentication**: JWT (JSON Web Tokens) & Password Hashing via `bcryptjs`
- **Testing**: Jest & Supertest automated API test suites

---

## Task Summary & Capabilities

### Task 1: Simple E-Commerce Store (`Task-1-Ecommerce`)
- **Features**: Product catalog with live search, category filtering, price/rating sorting, interactive shopping cart, stock validation, shipping address checkout, automated inventory deduction, JWT authentication, user order history, and Admin product management.
- **Backend Port**: 5001 | **Frontend Port**: 3001

### Task 2: Social Media Platform (`Task-2-Social-Media`)
- **Features**: Social media feed, post creation with image attachments, like/unlike toggling, nested comment threads, developer follow/unfollow social graph, personalized following feed, user search, and customizable user profiles.
- **Backend Port**: 5002 | **Frontend Port**: 3002

### Task 3: Project Management Tool (`Task-3-Project-Management`)
- **Features**: Group project creation, team invitations, multi-column Kanban board (To Do, In Progress, Review, Done), task cards with priority/due date/assignee, task comments, audit activity logs, and real-time Socket.IO board synchronization.
- **Backend Port**: 5003 | **Frontend Port**: 3003

### Task 4: Real-Time Communication App (`Task-4-Real-Time-Communication`)
- **Features**: Meeting room creation with 9-character Room IDs & optional passcodes, WebRTC multi-user peer-to-peer video calling, microphone/camera controls, browser screen sharing (`getDisplayMedia`), collaborative real-time HTML5 whiteboard, and secure file sharing with file type & size restrictions (10MB limit).
- **Backend Port**: 5004 | **Frontend Port**: 3004

---

## Quick Start & Installation

Each application in this repository is independently installable and runnable.

### To Run Any Application (Example: Task 1)
```bash
# 1. Configure Backend Environment Variables & Start Server
cd Task-1-Ecommerce/backend
cp .env.example .env
# Edit .env and set secure random values for JWT_SECRET (and ADMIN_REGISTRATION_KEY for Task 1)
npm install
npm run dev

# 2. Open another terminal and start Frontend
cd Task-1-Ecommerce/frontend
npm install
npm run dev
```

### To Run Automated Test Suites
```bash
cd Task-1-Ecommerce/backend && npm test
cd Task-2-Social-Media/backend && npm test
cd Task-3-Project-Management/backend && npm test
cd Task-4-Real-Time-Communication/backend && npm test
```

---

## Automated Test Results Overview

All test suites were executed using Jest & Supertest and passed with **100% success rate (26 / 26)**:
- **Task 1 API Tests**: 8 / 8 Passed
- **Task 2 API Tests**: 8 / 8 Passed
- **Task 3 API Tests**: 5 / 5 Passed
- **Task 4 API Tests**: 5 / 5 Passed

For complete details, see [docs/testing_report.md](docs/testing_report.md).
