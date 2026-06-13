# Recommendation Algorithm Documentation

## 1. Algorithm Selection Rationale

### Why Hybrid Content-Based Filtering was chosen
The hybrid content-based filtering approach was selected for this service recommendation system because it combines multiple data sources to provide personalized recommendations. Unlike pure collaborative filtering which suffers from the cold-start problem for new users, this hybrid approach leverages user interests, location, ratings, and activity patterns to generate relevant recommendations even for users with limited interaction history.

### Comparison with other approaches

| Approach | Pros | Cons | Suitable for our system? |
|----------|------|------|--------------------------|
| Collaborative Filtering | High accuracy for established users, discovers new interests | Cold-start problem, requires large user base, data sparsity issues | No - diploma project has limited users |
| Pure Content-Based | No cold-start problem, works with user profiles | Limited discovery, overspecialization, ignores social trends | Partial - but misses trending/popular services |
| Hybrid Content-Based | Combines user preferences with popularity signals, handles cold-start, scalable | More complex implementation, requires multiple data sources | Yes - optimal for service recommendation system |

## 2. Input Data

### What data is collected from users
The system collects explicit user interests (selected categories), implicit behavioral data through activity tracking, and optional location information for proximity-based recommendations.

### How it is collected (UserActivity entity)
User activities are tracked through the UserActivity entity in PostgreSQL, capturing actions like viewing services, clicking categories, searching, favoriting, booking, and reviewing services.

| Data | Collection Method | Used In |
|------|-------------------|---------|
| User Interests | Explicit selection during profile setup | Interest matching scoring |
| Location | Optional GPS coordinates from mobile/web app | Proximity scoring within 10km |
| Service Views | Automatic tracking when user views service details | Recent activity scoring |
| Category Clicks | Automatic tracking when user browses categories | Recent activity scoring |
| Favorites | User explicitly favorites services | Recent activity scoring |
| Bookings | User completes service booking | Recent activity scoring |
| Reviews | User submits ratings/reviews | Excludes already reviewed services |

## 3. Scoring Formula

### a) Mathematical notation:
Score(s,u) = Σ wᵢ × fᵢ(s,u)

Where:
- s = service
- u = user
- wᵢ = weight for factor i
- fᵢ(s,u) = binary function (1 if condition met, 0 otherwise)

### b) Expanded form with actual weights from code:
Score = (InterestMatch × 5) + (LocationProximity × 3) + (RatingBonus × 2) + (TrendingBonus × 2) + (RecentActivity × 1)

MAX Score = 13

### c) Table:

| Factor | Weight | Condition | Reason for this weight |
|--------|--------|-----------|-------------------------|
| Interest Match | 5 | Service category matches user's interests | Highest weight as it represents explicit user preferences |
| Location Proximity | 3 | Service within 10km of user location | Important for local services but less critical than interests |
| Rating Bonus | 2 | Average rating ≥ 4.5 stars | Quality indicator, moderate weight to avoid over-reliance |
| Trending Bonus | 2 | Service in top 20 trending (last 7 days) | Popularity signal, same weight as ratings for balance |
| Recent Activity | 1 | User recently viewed similar category | Behavioral signal, lowest weight as it's implicit |

## 4. Location Calculation (Haversine Formula)

### Why Haversine is used over Euclidean distance
Haversine formula calculates the great-circle distance between two points on a sphere (Earth), providing accurate distances for geographic coordinates. Euclidean distance assumes a flat plane and becomes increasingly inaccurate for larger distances, especially near the poles or across longitudes.

### Formula:
a = sin²(Δlat/2) + cos(lat₁) × cos(lat₂) × sin²(Δlon/2)  
c = 2 × atan2(√a, √(1-a))  
d = R × c  (R = 6371km)

### Actual code from calculateDistance():
```typescript
private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = this.toRadians(lat2 - lat1);
  const dLon = this.toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
```

### Example: distance between 2 Ulaanbaatar coordinates
Ulaanbaatar coordinates: (47.9203, 106.9203) to (47.97, 106.9203)  
Distance ≈ 5.5km (calculated using Haversine formula)

## 5. Cold Start Problem and Solution

### What is Cold Start problem?
The cold-start problem occurs when a recommendation system cannot provide personalized recommendations for new users who have no interaction history, interests, or behavioral data.

### How our system handles it
The system detects cold-start conditions and falls back to popularity-based recommendations using rating and trending signals.

### Pseudocode:
```
IF user.interests.length == 0 AND recentActivity.length == 0 AND userLocation == undefined
  THEN return getColdStartRecommendations(userId, limit, trendingServiceIds)
       → sort by score DESC, avgRating DESC, reviewCount DESC
ELSE
  THEN return scoredRecommendations()
```

### Why this approach is valid for new users
New users receive recommendations based on overall service quality (ratings) and current popularity trends, providing a reasonable starting point. As users interact with the system, recommendations become more personalized through accumulated activity data.

## 6. Algorithm Performance Analysis

### Time complexity: O(n) where n = number of services
The algorithm processes each service once, calculating scores based on user data. With batch processing of 100 services per batch, memory usage remains constant regardless of total service count.

### Batch processing: 100 services per batch → why?
Batch processing prevents loading all services into memory simultaneously, which could cause performance issues with large datasets. Each batch is processed independently, allowing the system to handle thousands of services efficiently.

### Memory optimization explanation
Services are loaded in batches of 100, processed, and discarded before loading the next batch. This approach ensures memory usage scales with batch size rather than total service count.

### Scalability limitations and future solutions
Current limitation: O(n) time complexity may become slow with millions of services. Future solutions include:
- Pre-computed user profiles
- Inverted index for interest matching
- Caching layer for trending services
- Distributed processing for large-scale deployments

## 7. Test Results

| Test ID | Test Name | Input | Expected | Result |
|---------|-----------|-------|----------|--------|
| 1.1 | User not found error | Invalid user ID | Throw 'User not found' | ✅ PASS |
| 1.2 | Cold start triggers fallback | User with no interests/activity | Call getColdStartRecommendations | ✅ PASS |
| 1.3 | Interest match scoring | User interested in 'cat-a', service in 'cat-a' | Score = 5 | ✅ PASS |
| 1.4 | Location proximity scoring | Service 5km from user location | Score = 3 | ✅ PASS |
| 1.5 | Rating bonus scoring | Service with avg rating 5.0 | Score = 2 | ✅ PASS |
| 1.6 | Trending bonus scoring | Trending service | Score = 2 | ✅ PASS |
| 1.7 | Recent activity scoring | Recent category view | Score = 1 | ✅ PASS |
| 1.8 | Exclude reviewed services | User reviewed service | Empty results | ✅ PASS |
| 1.9 | Sort by score descending | Multiple services with different scores | Higher scores first | ✅ PASS |
| 1.10 | Respect limit parameter | 2 services, limit=1 | 1 result returned | ✅ PASS |
| 2.1 | Distance calculation - same coordinates | Identical coordinates | Distance = 0 | ✅ PASS |
| 2.2 | Distance calculation - Ulaanbaatar | Ulaanbaatar coordinates | Distance ≈ 5km | ✅ PASS |
| 2.3 | Distance calculation - far locations | Distant coordinates | Distance > 10km | ✅ PASS |
| 3.1 | Cold start rating sorting | Services with different ratings | Higher ratings first | ✅ PASS |
| 3.2 | Cold start review count sorting | Same rating, different review counts | More reviews first | ✅ PASS |
| 3.3 | Cold start limit parameter | 2 services, limit=1 | 1 result returned | ✅ PASS |
| 4.1 | Maximum score calculation | All 5 factors apply | Score = 13 | ✅ PASS |

Total: 17 tests passed ✅

## 8. System Architecture Data Flow (ASCII diagram)

```
User Action (View/Click/Book/Favorite)
           ↓
    UserActivity Table (PostgreSQL)
           ↓
RecommendationService.getRecommendations()
           ↓
Scoring Engine (5 factors):
- Interest Match (5 pts)
- Location Proximity (3 pts) 
- Rating Bonus (2 pts)
- Trending Bonus (2 pts)
- Recent Activity (1 pt)
           ↓
RecommendationLog Table (analytics)
           ↓
API Response (JSON with scores/reasons)
           ↓
Frontend Display (React components)
```

## 9. Future Improvements

### Redis caching layer
Implement Redis to cache user profiles, trending services, and computed recommendations, reducing database load and improving response times for frequently accessed data.

### Machine Learning model integration
Train a collaborative filtering model using historical user-service interactions to complement the current rule-based scoring system.

### A/B testing framework
Develop an A/B testing infrastructure to evaluate different recommendation algorithms and scoring weights against user engagement metrics.

### Real-time recommendation updates via WebSocket
Implement WebSocket connections to push updated recommendations when user behavior changes, providing dynamic personalization without page refreshes.