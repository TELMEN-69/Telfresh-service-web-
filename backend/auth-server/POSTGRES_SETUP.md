# Telfresh PostgreSQL Authentication Backend

Complete authentication backend with PostgreSQL, Drizzle ORM, and JWT.

## 🚀 Quick Start

### 1. Install PostgreSQL
Download and install from [postgresql.org](https://www.postgresql.org/download/)

### 2. Create Database
```bash
# Open PostgreSQL CLI
psql -U postgres

# Create database
CREATE DATABASE telfresh;

# Exit
\q
```

### 3. Setup Environment
```bash
# Copy .env.example to .env
cp .env.example .env

# Edit .env with your PostgreSQL credentials
DATABASE_URL=postgresql://user:password@localhost:5432/telfresh
JWT_SECRET=your-secret-key-here-change-in-production
PORT=5000
```

### 4. Install Dependencies
```bash
npm install
```

### 5. Create Tables
```bash
npm run db:push
```

This creates the `users` table with all columns.

### 6. Start Server
```bash
npm run dev
```

Server will run on `http://localhost:5000`

---

## 📁 Project Structure

```
auth-server/
├── db/
│   ├── index.js          # Database connection & Drizzle instance
│   └── schema.js         # Drizzle ORM schema (users table)
├── controllers/
│   └── authController.js # Signup, login, getCurrentUser logic
├── middleware/
│   └── authMiddleware.js # JWT verification middleware
├── routes/
│   └── authRoutes.js     # Auth API endpoints
├── server.js             # Express app setup
├── drizzle.config.js     # Drizzle CLI configuration
├── .env.example          # Environment variables template
└── package.json          # Dependencies
```

---

## 🔐 Database Schema

### Users Table
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🛣️ API Endpoints

### Signup
```http
POST /api/auth/signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}

Response (201):
{
  "success": true,
  "message": "Account created successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

Response (200):
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### Get Current User (Protected)
```http
GET /api/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Response (200):
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

---

## 🔑 JWT Token Format

Tokens expire in **7 days**.

Token contains:
- `userId` - User ID from database
- `iat` - Issued at timestamp
- `exp` - Expiration timestamp

### How to Use Token in React

```javascript
// Save token after login
localStorage.setItem("token", data.token);

// Use token in API calls
const response = await fetch("/api/auth/me", {
  headers: {
    "Authorization": `Bearer ${localStorage.getItem("token")}`
  }
});

// Clear token on logout
localStorage.removeItem("token");
```

---

## 🛡️ Password Security

- Passwords hashed with **bcryptjs** (10 salt rounds)
- Never stored in plain text
- Minimum 6 characters required

---

## 📦 Available Commands

```bash
# Start development server (auto-reload)
npm run dev

# Start production server
npm start

# Push schema changes to database
npm run db:push

# Open Drizzle Studio (visual database editor)
npm run db:studio
```

---

## 🐛 Troubleshooting

### "Connection refused" error
- Check PostgreSQL is running
- Verify DATABASE_URL in .env
- Check credentials match PostgreSQL user

### "Database does not exist"
- Create database: `createdb telfresh`
- Or use pgAdmin GUI

### "Table does not exist"
- Run `npm run db:push` to create tables

### "Invalid token" error
- Token might be expired (7 day limit)
- Check JWT_SECRET is same in .env
- Verify token format: `Bearer {token}`

---

## 🚀 Next Steps

1. Update `JWT_SECRET` in `.env` for production
2. Add password reset functionality
3. Add email verification
4. Implement refresh tokens
5. Add rate limiting
6. Setup HTTPS in production

---

## 📚 Tech Stack

- **Express.js** - Web framework
- **PostgreSQL** - Database
- **Drizzle ORM** - Type-safe SQL query builder
- **JWT** - Token-based authentication
- **bcryptjs** - Password hashing
- **CORS** - Cross-origin requests

---

## 📝 Notes

- CORS enabled for all origins (change in production)
- Error messages are generic for security
- All endpoints use JSON requests/responses
- Database connection pooling via pg

