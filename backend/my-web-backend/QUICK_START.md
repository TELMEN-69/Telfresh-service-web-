# 🚀 Quick Start Guide - Recommendation Engine Backend

## ✅ What Was Created

### 1. **Project Structure** 
```
my-web-backend/
├── src/
│   ├── index.ts                          # Express app & routes
│   ├── entities/                         # TypeORM database models
│   │   ├── User.ts                       # User account model
│   │   ├── Category.ts                   # Service categories
│   │   ├── Service.ts                    # Services offered
│   │   ├── UserInterest.ts               # User's category interests
│   │   └── Review.ts                     # User reviews & ratings
│   ├── services/                         # Business logic layer
│   │   ├── AuthService.ts                # JWT & password hashing
│   │   └── RecommendationService.ts      # Recommendation algorithm
│   ├── controllers/                      # HTTP request handlers
│   │   ├── AuthController.ts             # Login/Register endpoints
│   │   └── RecommendationController.ts   # Recommendation endpoints
│   ├── middleware/                       # Express middleware
│   │   └── AuthMiddleware.ts             # JWT verification
│   └── database/
│       └── seeds.ts                      # Sample data generator
├── data-source.ts                        # TypeORM configuration
├── tsconfig.json                         # TypeScript config
├── package.json                          # Dependencies & scripts
├── .env                                  # Environment variables
└── README.md                             # Full documentation
```

### 2. **Database Schema** (5 Tables)

```sql
-- Users: Store user accounts
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  name VARCHAR NOT NULL,
  password VARCHAR NOT NULL,        -- bcrypt hashed
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
)

-- Categories: Service categories
CREATE TABLE categories (
  id UUID PRIMARY KEY,
  name VARCHAR UNIQUE NOT NULL,
  description TEXT,
  createdAt TIMESTAMP
)

-- Services: Individual services
CREATE TABLE services (
  id UUID PRIMARY KEY,
  name VARCHAR NOT NULL,
  description TEXT,
  price DECIMAL,
  categoryId UUID REFERENCES categories,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
)

-- UserInterests: N:M relationship (User ↔ Category)
CREATE TABLE user_interests (
  id UUID PRIMARY KEY,
  userId UUID REFERENCES users,
  categoryId UUID REFERENCES categories,
  createdAt TIMESTAMP,
  UNIQUE(userId, categoryId)        -- One interest per user per category
)

-- Reviews: User ratings of services
CREATE TABLE reviews (
  id UUID PRIMARY KEY,
  userId UUID REFERENCES users,
  serviceId UUID REFERENCES services,
  rating NUMERIC(3,1),              -- 1.0 to 5.0 stars
  comment TEXT,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
)
```

### 3. **API Endpoints** (6 Total)

#### Public Endpoints
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login & get JWT token
- `GET /api/health` - Health check

#### Protected Endpoints (Require JWT)
- `GET /api/recommendations` - Get 10 personalized recommendations
- `GET /api/recommendations/category/:categoryId` - Get category services
- `GET /api/recommendations?limit=20` - Custom number of recommendations

### 4. **Recommendation Algorithm** (Content-Based Filtering)

```
User John (interested in: Sports, Food)
    ↓
Step 1: Get user's interested categories → [Sports, Food]
    ↓
Step 2: Find all services in those categories
    ↓
Step 3: Filter services with rating ≥ 4.6 stars
    ↓
Step 4: Exclude services John already reviewed
    ↓
Step 5: Sort by rating (best first) & creation date (newest first)
    ↓
Step 6: Return top 10 recommendations
    ↓
Result: [FitPlex Gym (4.8⭐), Italian Bistro (4.7⭐), ...]
```

## 📋 Setup Instructions

### Step 1: Install Dependencies
```bash
cd c:\Users\user\Documents\my-web-backend
npm install
```

### Step 2: Setup PostgreSQL Database
```bash
# Option A: Using PostgreSQL CLI
psql -U postgres
CREATE DATABASE telfresh;
\q

# Option B: Using PostgreSQL GUI (pgAdmin)
# Create new database named "telfresh"
```

### Step 3: Configure Environment (Optional)
Edit `.env` file if your PostgreSQL settings are different:
```env
DB_HOST=localhost           # Your PostgreSQL host
DB_PORT=5432               # Your PostgreSQL port
DB_USERNAME=postgres       # Your DB username
DB_PASSWORD=postgres       # Your DB password
DB_DATABASE=telfresh
PORT=3001
JWT_SECRET=change_this_secret_key_in_production
```

### Step 4: Run Database Seeds
```bash
npm run seed
```
This creates:
- 3 test categories
- 15 test services
- 5 test users with interests and reviews

### Step 5: Start the Server
```bash
npm run dev
```
You should see:
```
✓ Database connected
🚀 Recommendation Engine API running on http://localhost:3001
```

## 🧪 Test the API

### Test 1: Health Check
```bash
curl http://localhost:3001/api/health
```

### Test 2: Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'
```
**Response:** You'll get a JWT token
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGc..."  ← COPY THIS
  }
}
```

### Test 3: Get Recommendations (Use token from Test 2)
```bash
curl http://localhost:3001/api/recommendations \
  -H "Authorization: Bearer eyJhbGc..."
```
**Response:** 10 personalized recommendations

## 📊 Sample Test Data

After running `npm run seed`, you can login with:

| Email | Password | Interested In |
|-------|----------|---------------|
| john@example.com | password123 | Sports, Food |
| alice@example.com | password123 | Beauty, Food |
| bob@example.com | password123 | Sports |
| emma@example.com | password123 | Beauty, Sports |
| david@example.com | password123 | Food, Beauty |

## 🔍 Understanding the Code

### AuthService.ts (Authentication)
```typescript
// Handles:
- User registration with password hashing
- Login with password validation
- JWT token generation & verification
```

### RecommendationService.ts (Core Algorithm)
```typescript
// Implements:
1. getRecommendations(userId) - Returns 10 personalized recommendations
   - Fetches user's interested categories
   - Queries services with avg rating ≥ 4.6
   - Excludes already-reviewed services
   - Sorts by rating & creation date
   - Returns with rating info

2. getServicesByCategory(categoryId) - Browse category services
```

### AuthMiddleware.ts (Security)
```typescript
// Protects routes by:
- Extracting JWT from "Authorization: Bearer <token>"
- Verifying token validity
- Attaching user info to request object
- Returning 401 if token is invalid/expired
```

## 🔐 Security Features

✅ **Password Hashing** - bcryptjs (10 salt rounds)  
✅ **JWT Authentication** - Tokens expire in 7 days  
✅ **Input Validation** - All endpoints validate input  
✅ **Error Handling** - No sensitive data in error messages  
✅ **CORS Enabled** - Configured for frontend on localhost:3000  

## 📈 Production Deployment

### Before Going Live

1. **Change JWT Secret**
   ```env
   JWT_SECRET=generate_strong_random_key_here
   ```

2. **Use Environment-Specific Config**
   ```env
   NODE_ENV=production
   DB_HOST=production_db_server
   ```

3. **Setup PostgreSQL Security**
   - Create dedicated database user
   - Configure firewall rules
   - Enable SSL connections

4. **API Rate Limiting** (Add if needed)
   ```bash
   npm install express-rate-limit
   ```

5. **Logging** (Add if needed)
   ```bash
   npm install winston
   ```

## 🐛 Troubleshooting

### Error: "Cannot connect to database"
```
✓ Check PostgreSQL is running
✓ Verify DB credentials in .env
✓ Ensure database "telfresh" exists
```

### Error: "Port 3001 already in use"
```bash
# Change port in .env
PORT=3002
```

### Error: "Invalid token"
```
✓ Make sure to copy entire token from login response
✓ Check Authorization header format: "Bearer <token>"
✓ Verify token hasn't expired (7 days default)
```

## 📚 Next Steps

1. **Integrate with Frontend**
   - Frontend makes POST to `/api/auth/login`
   - Store JWT token in localStorage/sessionStorage
   - Include token in Authorization header for protected requests

2. **Add More Features** (Optional)
   - User profile management endpoint
   - Add/edit/delete services (Admin)
   - Submit new reviews
   - Update user interests dynamically
   - Search services by keyword
   - Pagination for results

3. **Performance Optimization** (Optional)
   - Add caching (Redis)
   - Implement database indexing
   - Add query optimization
   - Setup monitoring/alerts

## 📞 Support

All code is well-commented! Open any file and read the comments to understand:
- What each function does
- What parameters it expects
- What it returns
- How relationships work

For detailed API documentation, see README.md

---

**You're all set!** 🎉 Your recommendation engine backend is ready to use.

Next: Connect it to your React frontend and start accepting user requests!

