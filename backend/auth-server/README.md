# ✅ Telfresh PostgreSQL Authentication Backend

**Complete, production-ready authentication system** with PostgreSQL, Drizzle ORM, JWT, and bcryptjs.

## 🎯 Features

✅ **User signup** - Create new accounts with validation  
✅ **User login** - Get JWT tokens for authentication  
✅ **Password security** - Hashed with bcryptjs (10 rounds)  
✅ **PostgreSQL** - Reliable, scalable database  
✅ **Drizzle ORM** - Type-safe SQL queries  
✅ **JWT tokens** - 7-day expiry, secure authentication  
✅ **Protected routes** - JWT middleware for API security  
✅ **Error handling** - Clean JSON responses, proper status codes  
✅ **CORS enabled** - Works seamlessly with React frontend  
✅ **Input validation** - All fields checked before database  

---

## ⚡ Quick Start (3 Commands)

```bash
# 1. Copy environment file
cp .env.example .env

# 2. Install & setup database
npm install && npm run db:push

# 3. Start server
npm run dev
```

**Server running:** `http://localhost:5000`

---

## 📚 Full Documentation

- **SETUP_COMPLETE.md** - Comprehensive setup guide (start here!)
- **POSTGRES_SETUP.md** - PostgreSQL-specific setup
- **REACT_INTEGRATION.md** - How to connect React frontend

---

## 🗄️ Database Setup

### 1. Create PostgreSQL Database

```bash
# Create database
createdb telfresh

# Or use pgAdmin GUI (create database named "telfresh")
```

### 2. Configure Environment

```bash
# Copy template
cp .env.example .env

# Edit .env with your credentials
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/telfresh
JWT_SECRET=change-this-to-random-secret
PORT=5000
NODE_ENV=development
```

### 3. Create Tables

```bash
npm run db:push
```

This creates the `users` table with all columns.

---

## 🛣️ API Endpoints

All endpoints use JSON and return JSON responses.

### 1️⃣ Signup - Create Account
```
POST /api/auth/signup
Content-Type: application/json

Request Body:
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
  "message": "Email already registered"
}
```

### 2️⃣ Login - Get Token
```
POST /api/auth/login
Content-Type: application/json

Request Body:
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

### 3️⃣ Get User - Verify Token (Protected)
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

## 📂 Project Structure

```
auth-server/
├── db/
│   ├── index.js              # Database connection & Drizzle client
│   └── schema.js             # User table schema (Drizzle ORM)
├── controllers/
│   └── authController.js     # Signup, login, get user logic
├── middleware/
│   └── authMiddleware.js     # JWT token verification
├── routes/
│   └── authRoutes.js         # API endpoint definitions
├── server.js                 # Express application setup
├── drizzle.config.js         # Drizzle ORM configuration
├── package.json              # Dependencies
├── .env.example              # Environment template (copy to .env)
├── README.md                 # This file
├── SETUP_COMPLETE.md         # Full setup guide
├── POSTGRES_SETUP.md         # PostgreSQL details
└── REACT_INTEGRATION.md      # React connection guide
```

---

## 🗃️ Database Schema

**Users Table** (created by `npm run db:push`):

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index for fast email lookups
CREATE UNIQUE INDEX email_idx ON users(email);
```

---

## 🚀 Running the Server

### Development (Auto-restart on changes)
```bash
npm run dev
```

### Production
```bash
npm start
```

**Expected Output:**
```
✓ PostgreSQL connected at 2024-01-15T10:30:45.123Z
✓ Server running on port 5000
✓ API base URL: http://localhost:5000/api
```

---

## 🧪 Testing Endpoints

### Using cURL

**Signup:**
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

**Login:**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test123456"
  }'
```

**Get Current User:**
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🔐 Security Features

✓ **Password Hashing** - bcryptjs with 10 salt rounds  
✓ **JWT Tokens** - Signed with secret key, 7-day expiry  
✓ **Input Validation** - Email format, password strength, field presence  
✓ **Unique Emails** - Database constraint prevents duplicates  
✓ **Error Masking** - Generic messages prevent user enumeration  
✓ **CORS Ready** - Enabled for frontend integration  
✓ **Token Verification** - Middleware validates all protected routes  

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| `express` | Web framework |
| `pg` | PostgreSQL driver |
| `drizzle-orm` | Type-safe ORM |
| `bcryptjs` | Password hashing |
| `jsonwebtoken` | JWT tokens |
| `cors` | Cross-origin requests |
| `dotenv` | Environment variables |
| `nodemon` | Dev auto-reload |
| `drizzle-kit` | ORM CLI tools |

---

## ⌨️ Available Commands

```bash
npm run dev          # Start server (development, auto-reload)
npm start            # Start server (production)
npm run db:push      # Create/update database tables
npm run db:studio    # Open visual database editor
npm install          # Install dependencies
```

---

## 🔑 Environment Variables

**Required in .env file:**

```
DATABASE_URL=postgresql://user:password@localhost:5432/telfresh
JWT_SECRET=your-secret-key-change-in-production
PORT=5000
NODE_ENV=development
```

**Where to get these:**
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Random string (change in production)
- `PORT` - Server port (default 5000)
- `NODE_ENV` - "development" or "production"

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| `database "telfresh" does not exist` | Run `createdb telfresh` |
| `FATAL: password authentication failed` | Check DATABASE_URL username/password |
| `table "users" does not exist` | Run `npm run db:push` |
| `ECONNREFUSED` | PostgreSQL not running (start it!) |
| `Invalid or expired token` | Token expired (7 days) or wrong secret |
| `Port 5000 already in use` | Change PORT in .env or kill process |

**See SETUP_COMPLETE.md for more troubleshooting.**

---

## 🔗 Connect React Frontend

See **REACT_INTEGRATION.md** for complete instructions on connecting your React app.

**Quick reference:**
```javascript
// Frontend API calls
const API_BASE_URL = "http://localhost:5000/api";

// Save token after login
localStorage.setItem("token", data.token);

// Use token in API calls
fetch(`${API_BASE_URL}/auth/me`, {
  headers: { "Authorization": `Bearer ${token}` }
});
```

---

## 📊 Token Format

**JWT Token contains:**
- User ID
- Issued at time (iat)
- Expiration time (exp) - 7 days

**How to verify tokens:**
- Visit [jwt.io](https://jwt.io) and paste your token
- You'll see the decoded payload and verify signature

---

## ✅ Production Checklist

Before deploying to production:

- [ ] Change `JWT_SECRET` to strong random string
- [ ] Change PostgreSQL password from default
- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS
- [ ] Setup PostgreSQL backups
- [ ] Add rate limiting
- [ ] Add logging & monitoring
- [ ] Update CORS origins (not *)
- [ ] Use environment-specific configs
- [ ] Test thoroughly

---

## 🎓 Next Features to Add

1. **Password Reset** - Email reset links
2. **Email Verification** - Confirm email before account active
3. **User Profile** - Update name, email, password
4. **Refresh Tokens** - Keep users logged in longer
5. **User Roles** - Admin, user, moderator etc.
6. **Two-Factor Auth** - SMS/email code verification
7. **Session Management** - Track login sessions
8. **Audit Logs** - Track user actions

---

## 📚 Tech Stack Details

- **Framework** - Express.js 4.18+
- **Database** - PostgreSQL 12+
- **ORM** - Drizzle 0.29+
- **Auth** - JWT (jsonwebtoken 9+)
- **Hashing** - bcryptjs 2.4+
- **Runtime** - Node.js 16+ (18+ recommended)

---

## 🤝 Support

**Having issues?**

1. Check **SETUP_COMPLETE.md** - full guide with examples
2. See **Troubleshooting** section above
3. Verify PostgreSQL is running
4. Check .env file has correct credentials
5. Check server logs for error messages

---

## 📄 License

MIT

---

**Start building! Your backend is ready. 🚀**

Head over to **SETUP_COMPLETE.md** for the comprehensive setup guide.
