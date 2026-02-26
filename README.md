# TaskFlow – Full-Stack Task Manager (MERN)

A production-ready Task Management Application built with the MERN stack, featuring JWT authentication, AES-256 payload encryption, pagination, filtering, and a premium dark-mode UI.

---

## 🏗️ Architecture Overview

```
d:\Project
├── server/                   # Node.js + Express REST API
│   └── src/
│       ├── config/db.js      # MongoDB (Mongoose) connection
│       ├── models/
│       │   ├── User.js       # User schema (bcrypt hashed passwords)
│       │   └── Task.js       # Task schema with compound indexes
│       ├── middleware/
│       │   ├── auth.js       # JWT cookie verification
│       │   ├── encrypt.js    # AES-256 (crypto-js) field encryption
│       │   └── errorHandler.js
│       ├── controllers/
│       │   ├── authController.js  # register, login, logout, me
│       │   └── taskController.js  # CRUD + pagination + search
│       ├── routes/
│       │   ├── auth.js
│       │   └── tasks.js
│       └── index.js          # Express app entry point
│
└── client/                   # React 18 + Vite SPA
    └── src/
        ├── contexts/AuthContext.jsx   # Auth state management
        ├── components/
        │   ├── ProtectedRoute.jsx
        │   └── TaskModal.jsx
        ├── pages/
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   └── Dashboard.jsx
        ├── services/api.js    # Axios instance with interceptors
        └── index.css          # Dark-mode design system
```

---

## 🔒 Security Features

| Feature | Implementation |
|---|---|
| Password hashing | `bcryptjs` with 12 salt rounds |
| Session tokens | JWT stored in **HTTP-only + Secure + SameSite** cookies |
| Payload encryption | **AES-256** on task `title` and `description` via `crypto-js` |
| Input validation | `express-validator` on all mutating endpoints |
| Rate limiting | 200 req/15min global; 20 req/15min on auth routes |
| Security headers | `helmet` middleware |
| CORS | Strict origin whitelist via `CLIENT_URL` env var |
| MongoDB injection | Mongoose typed schemas + sanitized inputs |

---

## 🚀 Local Setup

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier works)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd Project
```

### 2. Configure the Backend
```bash
cd server
cp .env.example .env
```
Edit `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/taskmanager
JWT_SECRET=supersecretjwtkey_atleast32chars!!
JWT_EXPIRES_IN=7d
ENCRYPTION_KEY=supersecretaeskey_atleast32chars!
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Install dependencies and start:
```bash
npm install
npm run dev
```
Server runs at `http://localhost:5000`

### 3. Configure the Frontend
```bash
cd ../client
# .env already set to VITE_API_URL=/api (uses Vite proxy to localhost:5000)
npm install
npm run dev
```
Open `http://localhost:5173`

---

## 🌐 API Documentation

### Base URL
- Development: `http://localhost:5000/api`
- Production: `https://your-backend.onrender.com/api`

> Authentication uses **HTTP-only cookies** — no need to manually attach tokens.

---

### Auth Endpoints

#### `POST /auth/register`
```json
Request:
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password1"
}

Response 201:
{
  "success": true,
  "message": "Registration successful",
  "user": { "id": "...", "name": "Jane Doe", "email": "jane@example.com" }
}
```

#### `POST /auth/login`
```json
Request:
{ "email": "jane@example.com", "password": "Password1" }

Response 200:
{
  "success": true,
  "message": "Login successful",
  "user": { "id": "...", "name": "Jane Doe", "email": "jane@example.com" }
}
```

#### `POST /auth/logout`
```json
Response 200: { "success": true, "message": "Logged out successfully" }
```

#### `GET /auth/me` *(protected)*
```json
Response 200:
{ "success": true, "user": { "id": "...", "name": "Jane Doe", "email": "jane@example.com" } }
```

---

### Task Endpoints *(all protected)*

#### `GET /tasks`
Query params: `page` (default: 1), `limit` (default: 8, max: 50), `status` (todo|in-progress|done), `search` (title keyword)

```json
Response 200:
{
  "success": true,
  "data": [
    {
      "_id": "65abc...",
      "title": "Implement login page",
      "description": "Build the auth UI components",
      "status": "done",
      "owner": "65xyz...",
      "createdAt": "2026-02-26T10:00:00.000Z",
      "updatedAt": "2026-02-26T12:00:00.000Z"
    }
  ],
  "pagination": { "total": 12, "page": 1, "limit": 8, "pages": 2 }
}
```

#### `POST /tasks`
```json
Request: { "title": "Write tests", "description": "Unit tests for API", "status": "todo" }
Response 201: { "success": true, "message": "Task created", "data": { ... } }
```

#### `PUT /tasks/:id`
```json
Request: { "status": "in-progress" }
Response 200: { "success": true, "message": "Task updated", "data": { ... } }
```

#### `DELETE /tasks/:id`
```json
Response 200: { "success": true, "message": "Task deleted" }
```

---

### Error Response Format
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Valid email required" }]
}
```

---

## ☁️ Deployment

### Backend → Render
1. Push `server/` to GitHub
2. New Web Service on Render → connect repo
3. Build command: `npm install`
4. Start command: `node src/index.js`
5. Add environment variables from `.env.example`

### Frontend → Vercel
1. Push `client/` to GitHub
2. Import project on Vercel
3. Set `VITE_API_URL=https://your-backend.onrender.com/api`
4. Deploy (Vite detected automatically)

---

## 🧪 Quick API Test (curl)

```bash
# Register
curl -c cookies.txt -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@test.com","password":"Password1"}'

# Create task (uses saved cookie)
curl -b cookies.txt -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"My first task","description":"Testing the API","status":"todo"}'

# List tasks with pagination + filter
curl -b cookies.txt "http://localhost:5000/api/tasks?page=1&limit=5&status=todo"
```
