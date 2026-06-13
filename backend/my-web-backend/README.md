# Recommendation Engine Backend API

A powerful Node.js/Express backend for intelligent service and advertisement recommendations using content-based filtering algorithm.

## 📋 Project Overview

This is a smart recommendation system that:
- Learns user interests across service categories
- Recommends high-quality services (≥4.6 stars average rating)
- Filters recommendations based on user preferences
- Uses JWT authentication for security
- Built with TypeORM for type-safe database operations

## 🔧 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Language**: TypeScript

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Setup Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   - Copy `.env` file (already created)
   - Update database connection details if needed:
     ```env
     DB_HOST=localhost
     DB_PORT=5432
     DB_USERNAME=postgres
     DB_PASSWORD=postgres
     DB_DATABASE=telfresh
     ```

3. **Create PostgreSQL database**
   ```sql
   CREATE DATABASE telfresh;
   ```

4. **Run migrations (Optional if using TypeORM CLI)**
   ```bash
   npm run migration:run
   ```

5. **Seed database with sample data**
   ```bash
   npm run seed
   ```
   This creates:
   - 3 Categories (Sports, Beauty, Food)
   - 15 Services
   - 5 Test Users
   - Sample Reviews and Interests

## 🚀 Running the Server

### Development Mode
```bash
npm run dev
```
Server starts on `http://localhost:3001`

### Production Mode
```bash
npm run build
npm start
```

## 📚 API Endpoints

### Authentication

#### Register New User
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "securePassword123"
}

Response (201 Created):
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "createdAt": "2024-04-16T..."
    }
  }
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}

Response (200 OK):
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Recommendations (Protected - Requires JWT Token)

#### Get Personalized Recommendations
```http
GET /api/recommendations?limit=10
Authorization: Bearer <your_jwt_token>

Response (200 OK):
{
  "success": true,
  "message": "Found 10 recommendations for you",
  "data": {
    "recommendations": [
      {
        "id": "uuid",
        "name": "FitPlex Gym",
        "description": "Modern gym with full equipment...",
        "price": "49.99",
        "category": {
          "id": "uuid",
          "name": "Sports & Fitness"
        },
        "averageRating": "4.80",
        "reviewCount": 5,
        "recommendationReason": "Popular service in your interest (4.8 ⭐)"
      },
      ...
    ],
    "count": 10
  }
}
```

#### Get Services by Category
```http
GET /api/recommendations/category/{categoryId}?limit=10
Authorization: Bearer <your_jwt_token>

Response (200 OK):
{
  "success": true,
  "message": "Found 8 services in this category",
  "data": {
    "services": [
      {
        "id": "uuid",
        "name": "Service Name",
        "avgRating": "4.75",
        "reviewCount": 12
      },
      ...
    ],
    "count": 8
  }
}
```

## 🔐 Authentication Flow

1. **Register** - Create account with email, name, password
2. **Login** - Get JWT token by providing email and password
3. **Use Token** - Include token in `Authorization: Bearer <token>` header
4. **Token Expires** - Default expiration: 7 days (configurable via JWT_EXPIRE)

## 🧠 Recommendation Algorithm

The system uses **Content-Based Filtering**:

1. **Identify User Interests** - Fetch categories user marked as interested
2. **Find Relevant Services** - Query services in user's interested categories
3. **Filter by Quality** - Keep only services with average rating ≥ 4.6 stars
4. **Exclude Known Items** - Remove services user has already reviewed
5. **Rank Results** - Sort by rating (highest first), then by creation date (newest first)
6. **Limit Results** - Return top N recommendations (default: 10)

### Example Scenario
- User "John" is interested in: Sports & Fitness, Food & Dining
- Recommendation engine will:
  - Find all services in Sports & Fitness and Food & Dining categories
  - Filter to only high-rated services (≥4.6 stars)
  - Exclude services John has already reviewed
  - Return 10 best-matching services ranked by rating

## 📊 Database Schema

### Users
- `id` (UUID, Primary Key)
- `email` (VARCHAR, Unique)
- `name` (VARCHAR)
- `password` (VARCHAR, hashed)
- `createdAt` (Timestamp)
- `updatedAt` (Timestamp)

### Categories
- `id` (UUID, Primary Key)
- `name` (VARCHAR, Unique)
- `description` (TEXT)
- `createdAt` (Timestamp)

### Services
- `id` (UUID, Primary Key)
- `name` (VARCHAR)
- `description` (TEXT)
- `price` (DECIMAL)
- `categoryId` (UUID, Foreign Key → Categories)
- `createdAt` (Timestamp)
- `updatedAt` (Timestamp)

### UserInterests (N:M Junction)
- `id` (UUID, Primary Key)
- `userId` (UUID, Foreign Key → Users)
- `categoryId` (UUID, Foreign Key → Categories)
- `createdAt` (Timestamp)
- Constraint: Unique(userId, categoryId)

### Reviews
- `id` (UUID, Primary Key)
- `userId` (UUID, Foreign Key → Users)
- `serviceId` (UUID, Foreign Key → Services)
- `rating` (NUMERIC 1-5)
- `comment` (TEXT)
- `createdAt` (Timestamp)
- `updatedAt` (Timestamp)

## 🔗 Relationships

```
User (1) ──── (N) Review
User (N) ──── (M) Category (via UserInterest)
Category (1) ──── (N) Service
Service (1) ──── (N) Review
```

## 📝 Sample Test Users (After Seeding)

| Email | Password | Interests |
|-------|----------|-----------|
| john@example.com | password123 | Sports, Food |
| alice@example.com | password123 | Beauty, Food |
| bob@example.com | password123 | Sports |
| emma@example.com | password123 | Beauty, Sports |
| david@example.com | password123 | Food, Beauty |

## 🛠️ Development

### Project Structure
```
src/
  ├── index.ts                 # Express app setup and routes
  ├── entities/                # TypeORM entities
  │   ├── User.ts
  │   ├── Category.ts
  │   ├── Service.ts
  │   ├── UserInterest.ts
  │   └── Review.ts
  ├── services/                # Business logic
  │   ├── AuthService.ts
  │   └── RecommendationService.ts
  ├── controllers/             # HTTP request handlers
  │   ├── AuthController.ts
  │   └── RecommendationController.ts
  ├── middleware/              # Express middleware
  │   └── AuthMiddleware.ts
  └── database/
      └── seeds.ts             # Sample data seeder
```

### Key Features Implemented

✅ User Registration with password hashing  
✅ Login with JWT token generation  
✅ Protected routes with JWT middleware  
✅ Content-based recommendation algorithm  
✅ Category-based service browsing  
✅ Average rating calculation  
✅ Review count tracking  
✅ TypeORM with PostgreSQL  
✅ CORS enabled for frontend integration  
✅ Comprehensive error handling  
✅ Input validation  
✅ Database seeding with sample data  

## 🧪 Testing the API

### Using cURL

1. **Register User**
   ```bash
   curl -X POST http://localhost:3001/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","name":"Test User","password":"pass123"}'
   ```

2. **Login**
   ```bash
   curl -X POST http://localhost:3001/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"john@example.com","password":"password123"}'
   ```

3. **Get Recommendations** (Replace TOKEN with JWT from login)
   ```bash
   curl -X GET http://localhost:3001/api/recommendations \
     -H "Authorization: Bearer TOKEN"
   ```

### Using Postman

1. Import collection or create requests manually
2. For protected endpoints, set Authorization tab:
   - Type: Bearer Token
   - Token: (paste JWT from login response)

## ⚙️ Configuration

### Environment Variables (.env)

- `DB_HOST` - PostgreSQL host
- `DB_PORT` - PostgreSQL port
- `DB_USERNAME` - Database username
- `DB_PASSWORD` - Database password
- `DB_DATABASE` - Database name
- `PORT` - Express server port
- `NODE_ENV` - Environment (development/production)
- `JWT_SECRET` - Secret key for JWT signing
- `JWT_EXPIRE` - Token expiration time
- `CORS_ORIGIN` - Frontend URL for CORS

## 🚨 Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

Common HTTP Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (auth error)
- `404` - Not Found
- `500` - Internal Server Error

## 📈 Future Enhancements

- [ ] Collaborative filtering recommendations
- [ ] Trending services calculation
- [ ] Recommendation explanations
- [ ] Rate limiting and caching
- [ ] Analytics dashboard
- [ ] Admin management panel
- [ ] Service creation/update endpoints
- [ ] Review moderation
- [ ] User preference fine-tuning
- [ ] A/B testing for algorithm variations

## 📄 License

ISC

## 👤 Author

Created as a smart recommendation system for service discovery and advertising.

---

**Need Help?**
- Check API endpoints in `/api/health`
- Review sample data by logging in with test credentials
- Check `.env` for configuration
- Check PostgreSQL connection settings if database errors occur

