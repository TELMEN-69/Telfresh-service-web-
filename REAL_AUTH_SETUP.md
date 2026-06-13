# Telfresh Real Authentication System - Setup Guide

Complete setup for Node.js/Express/MongoDB authentication backend + React frontend.

## 📋 What You Have

### Backend (New)
✅ Node.js/Express authentication server
✅ MongoDB integration with Mongoose  
✅ JWT authentication (7-day tokens)
✅ Password hashing with bcryptjs
✅ User signup & login APIs
✅ Protected routes with middleware

### Frontend (Updated)
✅ React LoginPage connected to backend
✅ Real API calls (no simulation)
✅ JWT token storage in localStorage
✅ Clean error messages
✅ Loading states & redirects

## 🚀 Quick Start (5 minutes)

### 1. MongoDB Setup

**Cloud (Easiest):**
```
1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up (free)
3. Create cluster
4. Get connection string
```

**Or Local:**
```
1. Download MongoDB from mongodb.com/try/download/community
2. Install and run
3. Use: mongodb://localhost:27017/telfresh
```

### 2. Backend Setup

```bash
cd Telfresh/backend/auth-server
npm install

# Create .env file
echo MONGO_URI=mongodb://localhost:27017/telfresh > .env
echo JWT_SECRET=your_secret_key_change_in_production >> .env
echo PORT=5000 >> .env

# Start backend
npm run dev
```

Expected output:
```
Server running on port 5000
MongoDB connected: localhost
```

### 3. Frontend Already Updated ✓

The LoginPage.js is already connected to:
- ✅ Backend API endpoint: `http://localhost:5000/api/auth/login`
- ✅ Sends email & password
- ✅ Stores JWT in localStorage
- ✅ Redirects on success

Just start React:
```bash
cd Telfresh/frontend/my-web
npm start
```

### 4. Test It

1. Open http://localhost:3000
2. Click Login
3. Try login (no account yet)
4. Should show error from backend ✓

## 📁 Backend File Structure

```
auth-server/
├── server.js                    ← Main Express app
├── package.json                 ← Dependencies
├── .env                         ← Config (create from .env.example)
├── .env.example                 ← Template
├── config/
│   └── db.js                   ← MongoDB connection
├── models/
│   └── User.js                 ← User schema + methods
├── routes/
│   └── authRoutes.js           ← /signup & /login endpoints
├── controllers/
│   └── authController.js       ← Signup & login logic
└── middleware/
    └── authMiddleware.js       ← JWT verification
```

## 🔌 API Endpoints

All routes: `POST/GET http://localhost:5000/api/auth`

### Signup
```
POST /api/auth/signup
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "passwordConfirm": "password123"
}

Response:
{
  "success": true,
  "token": "eyJhbGc...",
  "user": { "id": "...", "name": "John", "email": "john@..." }
}
```

### Login
```
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "password123"
}

Response:
{
  "success": true,
  "token": "eyJhbGc...",
  "user": { "id": "...", "name": "John", "email": "john@..." }
}
```

### Protected Route (example)
```
GET /api/auth/me
Headers: Authorization: Bearer <token>

Response:
{
  "success": true,
  "message": "You are authenticated",
  "userId": "..."
}
```

## 🔐 How It Works

### User Signup
1. React sends: name, email, password
2. Backend validates input
3. Password hashed with bcryptjs (10 rounds)
4. User saved to MongoDB
5. JWT token generated
6. Token & user returned to React

### User Login
1. React sends: email, password
2. Backend finds user by email
3. Password compared with hash
4. JWT token generated if match
5. Token stored in localStorage (React)
6. Redirect to home page

### Protected API Calls
1. React sends token in header: `Authorization: Bearer token`
2. Middleware verifies JWT signature
3. If valid → access granted
4. If invalid → 401 error

## 💾 Token Management (React)

After successful login, token is stored:
```javascript
localStorage.setItem("token", data.token);
localStorage.setItem("user", JSON.stringify(data.user));
```

Access token anywhere:
```javascript
const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));
```

Make authenticated request:
```javascript
const response = await fetch("http://localhost:5000/api/auth/me", {
  headers: {
    "Authorization": `Bearer ${token}`
  }
});
```

## 🚪 Logout (Add to Navbar/Home)

```javascript
const handleLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "/login";
};
```

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| Backend won't start | Check MongoDB is running, verify .env settings |
| MongoDB connection error | Check connection string in .env, firewall |
| Login API fails | Ensure backend is running on http://localhost:5000 |
| "CORS error" | Backend has CORS enabled, check API_BASE_URL in React |
| Port 5000 in use | Change PORT in .env or kill process: `npx kill-port 5000` |
| Token expired | Tokens last 7 days, user must login again |

## 📝 Environment Variables

**Backend (.env):**
```
MONGO_URI=mongodb://localhost:27017/telfresh
JWT_SECRET=your_secret_key_here
PORT=5000
NODE_ENV=development
```

**Frontend (LoginPage.js):**
```javascript
const API_BASE_URL = "http://localhost:5000/api";
```

## ✨ Features Implemented

✅ User registration with validation
✅ Secure password hashing
✅ JWT authentication
✅ Login with email/password
✅ Protected routes middleware
✅ Token storage in localStorage
✅ Error handling & messages
✅ Loading states
✅ Form validation (frontend & backend)
✅ Clean JSON responses
✅ CORS enabled

## 🔜 Next Steps

1. **Create Signup Page** - Call `/api/auth/signup` endpoint
2. **Protect Dashboard** - Check token before rendering
3. **Add Logout Button** - Clear localStorage
4. **Create Profile Page** - Call `/api/auth/me` with token
5. **Add Refresh Token** - Extend session without re-login
6. **Email Verification** - Verify email before login
7. **Password Reset** - Recovery flow

## 🚨 Security Notes

**Before Production:**
1. Change `JWT_SECRET` to random string: `openssl rand -base64 32`
2. Use HTTPS (not HTTP)
3. Add password complexity rules
4. Reduce token expiry (1 hour instead of 7 days)
5. Implement refresh tokens
6. Add rate limiting
7. Use environment variables for all secrets
8. Add email verification
9. Add 2FA option
10. Audit logs

## 📞 Quick Commands

```bash
# Start backend
cd Telfresh/backend/auth-server && npm run dev

# Start frontend
cd Telfresh/frontend/my-web && npm start

# Check backend health
curl http://localhost:5000

# Test login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"password123"}'
```

## 📚 File Locations

| File | Path |
|------|------|
| Backend Server | `Telfresh/backend/auth-server/server.js` |
| User Model | `Telfresh/backend/auth-server/models/User.js` |
| Auth Routes | `Telfresh/backend/auth-server/routes/authRoutes.js` |
| Login Component | `Telfresh/frontend/my-web/src/pages/LoginPage.js` |
| Auth CSS | `Telfresh/frontend/my-web/src/styles/Auth.css` |

---

**Everything is ready! Start with Step 1 above. 🎉**
