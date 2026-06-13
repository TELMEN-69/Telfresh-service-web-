# 🚀 Telfresh - Complete Setup Guide

Your full-stack service booking platform with AI-powered recommendations is ready! Here's how to get everything running.

---

## ✅ Current Status

### ✓ Frontend (React)
- **Location**: `c:\Users\user\Documents\my-web`
- **Status**: ✅ All dependencies installed
- **Features**: 
  - Modern UI with authentication (login/register)
  - Service catalog with search & filtering
  - Booking modal with date/time picker
  - Premium Telfresh branding with isometric cube logo
  - Neon Mint color scheme

### ✓ Backend (Node.js + Express + TypeORM)
- **Location**: `c:\Users\user\Documents\my-web-backend`
- **Status**: ✅ All dependencies installed
- **Features**:
  - JWT authentication (register, login)
  - Content-based recommendation algorithm
  - RESTful API endpoints
  - PostgreSQL database with TypeORM
  - Sample data seeding

---

## 📋 Prerequisites

Before running the servers, ensure you have:

1. **Node.js & npm** ✅ (Already verified)
2. **PostgreSQL** (Must be installed and running)
   - Download: https://www.postgresql.org/download/windows/
   - Default credentials: username=`postgres`, password=`postgres`, port=`5432`

---

## 🔧 Setup Steps

### Step 1: Ensure PostgreSQL is Running

**On Windows:**
```powershell
# Open Services and verify "postgresql-x64-xx" is running
# OR use command line:
Get-Service | Where-Object {$_.Name -like "*postgres*"} | Start-Service
```

### Step 2: Create the Database

Open **pgAdmin** or **psql** terminal and run:

```sql
CREATE DATABASE telfresh;
```

Or via PowerShell:
```powershell
psql -U postgres -c "CREATE DATABASE telfresh;"
```

### Step 3: Seed Sample Data

From `c:\Users\user\Documents\my-web-backend`:
```powershell
npm run seed
```

This creates:
- 5 sample users
- 3 categories (Hair, Spa, Massage, etc.)
- 15 services with ratings
- Sample reviews

**Test Credentials** (after seeding):
- Email: `john@example.com`
- Password: `password123`

---

## 🎯 Running the Application

### Terminal 1: Start Backend Server

```powershell
cd c:\Users\user\Documents\my-web-backend
npm run dev
```

**Expected output:**
```
Database connected successfully
API running on http://localhost:3001
```

### Terminal 2: Start Frontend Server

```powershell
cd c:\Users\user\Documents\my-web
npm start
```

**Expected output:**
```
Compiled successfully!
You can now view my-web in the browser.
  Local: http://localhost:3000
```

---

## 🧪 Testing the Full System

1. **Open Browser**: http://localhost:3000
2. **Click "Sign Up"** to create new account OR
3. **Click "Login"** and use: `john@example.com` / `password123`
4. **Browse Services**: Filter by category, search by name/location
5. **Book a Service**: Select a service and fill the booking form
6. **Check Recommendations** (Future Feature): After booking, get personalized recommendations

---

## 📁 Project Structure

```
my-web/ (Frontend)
├── src/
│   ├── App.js (Main component with auth & service logic)
│   ├── App.css (Premium styling)
│   ├── components/
│   │   ├── Logo.js (Isometric cube logo)
│   │   └── ServiceCard.js (Service display card)
│   └── index.js

my-web-backend/ (Backend)
├── src/
│   ├── index.ts (Express app setup)
│   ├── data-source.ts (Database config)
│   ├── entities/ (5 TypeORM models)
│   ├── services/ (Auth & Recommendation logic)
│   ├── controllers/ (API handlers)
│   ├── middleware/ (JWT auth)
│   └── database/seeds.ts (Sample data)
├── package.json
├── tsconfig.json
└── .env (Configuration)
```

---

## 🔌 API Endpoints

**Authentication:**
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login user

**Recommendations (Protected - Requires JWT):**
- `GET /api/recommendations` - Get personalized recommendations
- `GET /api/recommendations/category/:id` - Get by category

---

## 🎨 Design System

**Colors:**
- Primary: Deep Navy Blue `#1A2B48`
- Accent: Neon Mint `#3EB489`
- Background: White

**Typography:**
- Logo: "Telfresh" with gradient text
- Modern, clean, minimalist aesthetic

**Logo:**
- Isometric unfolding cube (service ecosystem)
- Four-pointed smart spark (AI intelligence)
- High-contrast, flat vector design

---

## 🛠️ Environment Configuration

**Backend (.env):**
```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=telfresh
PORT=3001
JWT_SECRET=your_jwt_secret_key_change_this_in_production_!@#$%
JWT_EXPIRE=7d
CORS_ORIGIN=http://localhost:3000
```

**Frontend:**
- Backend URL: `http://localhost:3001/api`
- Configured in `App.js`

---

## 🐛 Troubleshooting

### PostgreSQL Connection Error
- ✓ Verify PostgreSQL service is running
- ✓ Check credentials in `.env` match your setup
- ✓ Ensure database `telfresh` exists

### Backend Won't Start
- ✓ Run `npm install` in `my-web-backend/`
- ✓ Check port 3001 is not in use: `Get-NetTcpConnection -LocalPort 3001`

### Frontend Won't Compile
- ✓ Run `npm install --legacy-peer-deps` in `my-web/`
- ✓ Clear npm cache: `npm cache clean --force`

### Can't Login After Seeding
- ✓ Run `npm run seed` again to create test data
- ✓ Verify database connection works
- ✓ Check backend logs for errors

---

## 📊 Recommendation Algorithm

The backend uses **content-based filtering**:
1. Get user's interested categories
2. Query services with average rating ≥ 4.6 stars
3. Exclude services user has already reviewed
4. Sort by rating (descending) and recency
5. Return top 10 results

This avoids the "cold start" problem for new users.

---

## 🔐 Security Notes

⚠️ **Development Only:**
- JWT secret is hardcoded (change in production)
- CORS allows localhost:3000 only
- Passwords hashed with bcryptjs (10 rounds)

---

## 🎯 Next Steps

1. ✅ Follow setup steps above
2. ✅ Start both servers
3. ✅ Create account or login
4. ✅ Browse and book services
5. 🚀 Deploy to production (update secrets & URLs)

---

## 📞 Quick Commands

```powershell
# Backend
cd c:\Users\user\Documents\my-web-backend
npm run dev          # Start development server
npm run seed         # Seed sample data
npm run build        # Compile TypeScript

# Frontend
cd c:\Users\user\Documents\my-web
npm start            # Start React app
npm run build        # Build for production
```

---

**Telfresh is ready to serve! 🚀✨**

