# Telfresh Complete Backend Setup - PostgreSQL Edition

## Overview
This is a **complete, production-ready authentication backend** using:
- **Node.js + Express** - Web server
- **PostgreSQL** - Database
- **Drizzle ORM** - Modern SQL query builder
- **JWT** - Secure token authentication
- **bcryptjs** - Password hashing

## ⚡ 5-Step Quick Start

### Step 1: Install PostgreSQL
- **Windows**: Download from [postgresql.org](https://www.postgresql.org/download/windows/)
- **Mac**: `brew install postgresql@15`
- **Linux**: `sudo apt-get install postgresql postgresql-contrib`

### Step 2: Create Database
```bash
# Open PostgreSQL command line
psql -U postgres

# Create the database
CREATE DATABASE telfresh;

# Exit
\q
```

### Step 3: Setup Environment Variables
```bash
# Navigate to auth-server folder
cd Telfresh/backend/auth-server

# Copy example file
cp .env.example .env

# Edit .env (replace with your PostgreSQL credentials):
# DATABASE_URL=postgresql://postgres:your_password@localhost:5432/telfresh
# JWT_SECRET=change_this_to_random_secret
# PORT=5000
```

### Step 4: Install Dependencies & Create Tables
```bash
npm install
npm run db:push
```

### Step 5: Start Server
```bash
npm run dev
```

✓ Server running on `http://localhost:5000`

---

## 📁 Complete File Structure

```
auth-server/
├── db/
│   ├── index.js              # Database connection (Drizzle instance)
│   └── schema.js             # Drizzle schema (users table definition)
├── controllers/
│   └── authController.js     # Signup/Login/GetUser logic
├── middleware/
│   └── authMiddleware.js     # JWT token verification
├── routes/
│   └── authRoutes.js         # API endpoint definitions
├── server.js                 # Express app (main file)
├── drizzle.config.js         # Drizzle CLI config
├── package.json              # Dependencies list
├── .env.example              # Template for environment variables
├── .env                      # Your actual environment variables (create this)
└── POSTGRES_SETUP.md         # Setup guide
```

---

## 🗄️ Database Schema

**Users Table** (created automatically via `npm run db:push`):
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Unique index on email for fast lookups
CREATE UNIQUE INDEX email_idx ON users(email);
```

---

## 🛣️ All API Endpoints

### 1️⃣ Signup - Create New Account
```
POST /api/auth/signup
Content-Type: application/json

Body:
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepass123",
  "confirmPassword": "securepass123"
}

Success Response (201):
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

Error Response (400):
{
  "success": false,
  "message": "Email already registered" or "Passwords do not match"
}
```

### 2️⃣ Login - Get JWT Token
```
POST /api/auth/login
Content-Type: application/json

Body:
{
  "email": "john@example.com",
  "password": "securepass123"
}

Success Response (200):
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

Error Response (401):
{
  "success": false,
  "message": "Invalid email or password"
}
```

### 3️⃣ Get Current User - Verify Token (Protected)
```
GET /api/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Success Response (200):
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}

Error Response (401):
{
  "success": false,
  "message": "Invalid or expired token. Please log in again."
}
```

---

## 🧪 Test Endpoints with cURL

### Test Signup
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "test123456",
    "confirmPassword": "test123456"
  }'
```

### Test Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test123456"
  }'
```

### Test Get Current User (Replace TOKEN with actual token)
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

---

## 🔐 JWT Token Details

**What's in the token:**
- User ID
- Issue time (iat)
- Expiration time (exp) - 7 days from login

**Token Format:** `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

**Token Lifespan:** 7 days (604,800 seconds)

---

## 🔒 How to Use Tokens in React

### Save Token After Login
```javascript
const response = await fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});

const data = await response.json();
if (data.success) {
  // Save token to localStorage
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
  
  // Redirect to dashboard
  navigate('/dashboard');
}
```

### Use Token in Protected API Calls
```javascript
const token = localStorage.getItem('token');

const response = await fetch('http://localhost:5000/api/auth/me', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### Clear Token on Logout
```javascript
localStorage.removeItem('token');
localStorage.removeItem('user');
navigate('/login');
```

---

## 🛠️ Available npm Commands

```bash
# Development (auto-restart on file changes)
npm run dev

# Production
npm start

# Push schema changes to database
npm run db:push

# Open Drizzle Studio (visual DB editor)
npm run db:studio

# (After initial setup, you can use npm install to install dependencies)
npm install
```

---

## 🐛 Common Issues & Fixes

| Issue | Solution |
|-------|----------|
| `ECONNREFUSED` | PostgreSQL not running. Start it in pgAdmin or terminal |
| `database "telfresh" does not exist` | Run `createdb telfresh` |
| `table "users" does not exist` | Run `npm run db:push` |
| `FATAL: password authentication failed` | Check DATABASE_URL credentials in .env |
| `Invalid or expired token` | Token expired (7 days) or wrong JWT_SECRET |
| `CORS error from React` | CORS enabled by default, but check browser console |

---

## 🔄 Connecting React Frontend

### Update LoginPage.js
```javascript
// Use this API base URL
const API_BASE_URL = "http://localhost:5000/api";

// Signup
const response = await fetch(`${API_BASE_URL}/auth/signup`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name, email, password, confirmPassword })
});

// Login
const response = await fetch(`${API_BASE_URL}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password })
});
```

### Key Points
- **Backend runs on port 5000**
- **Frontend runs on port 3000**
- **CORS is enabled** (no cross-origin issues)
- **Tokens saved to localStorage**
- **Token duration: 7 days**

---

## 📊 Database Schema Visualization

```
┌─────────────────────────────────┐
│          users table            │
├─────────────────────────────────┤
│ id (serial)      [PRIMARY KEY]  │
│ name (text)      [NOT NULL]     │
│ email (text)     [UNIQUE, NOT NULL] │
│ password (text)  [NOT NULL]     │
│ created_at (timestamp)          │
└─────────────────────────────────┘
     ↑
     └── indexed for fast email lookups
```

---

## 🚀 Production Checklist

- [ ] Change `JWT_SECRET` to a strong random string
- [ ] Change PostgreSQL password from default
- [ ] Set `NODE_ENV=production` in .env
- [ ] Enable HTTPS
- [ ] Add rate limiting to prevent brute force
- [ ] Add email verification
- [ ] Add password reset flow
- [ ] Setup logging & monitoring
- [ ] Add refresh tokens (optional)
- [ ] Setup automated backups for PostgreSQL

---

## 📚 Code Examples

### Working with Drizzle ORM

**Find user by email:**
```javascript
const users = await db
  .select()
  .from(usersTable)
  .where(eq(usersTable.email, email))
  .limit(1);

const user = users[0];
```

**Insert new user:**
```javascript
const newUser = await db
  .insert(usersTable)
  .values({ name, email, password: hashedPassword })
  .returning({ id: usersTable.id, email: usersTable.email });
```

**Hash password:**
```javascript
const hashedPassword = await bcrypt.hash(password, 10);
```

**Compare password:**
```javascript
const isValid = await bcrypt.compare(enteredPassword, hashedPassword);
```

---

## 🎓 Learning Resources

- [Express.js Docs](https://expressjs.com/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Drizzle ORM Docs](https://orm.drizzle.team/)
- [JWT.io](https://jwt.io/)
- [bcryptjs Docs](https://github.com/dcodeIO/bcrypt.js)

---

## 📞 Support

If you encounter issues:

1. Check the **Troubleshooting** section above
2. Verify PostgreSQL is running
3. Check .env file has correct credentials
4. Check server logs for error messages
5. Test endpoints with cURL first
6. Then test with React

---

**Happy Coding! 🎉**
