# Diploma Defense Demo Script
## Project: Smart Web System for Service Recommendations

## BEFORE DEFENSE (Preparation Checklist)
- [ ] Backend running on localhost:3000
- [ ] Frontend running on localhost:5173
- [ ] Database has at least 10 services
- [ ] Test user account ready (email/password)
- [ ] Browser DevTools open on Network tab
- [ ] ALGORITHM_EXPLANATION.md open in second window

## OPENING STATEMENT (1 minute)
"Good afternoon professors. Today I'm presenting my diploma project: a smart web system for recommending local service places like gyms, spas, and salons. This system solves the problem of information overload for users searching for services, by using a hybrid recommendation algorithm that personalizes suggestions based on user interests, location, and behavior. The system benefits both customers who get relevant recommendations and businesses that get better visibility. I built this using React and TypeScript for the frontend, Node.js with TypeORM for the backend, and PostgreSQL for the database."

## DEMO STEP 1: Show Cold Start (2 minutes)
**Action:** Open the application in browser, login with a NEW user account that has no interests or activity history.

**Expected:** The RecommendationSection on homepage shows 6 services with high ratings, and browser console shows score values like "Recommendation score for Service Name: 4".

**What to say:** "Let's start with the cold-start problem. When a new user signs up with no preferences or history, our system doesn't have data to personalize recommendations. Instead of showing nothing, we fall back to showing the highest-rated services across all categories. As you can see, the system displays top-rated services, and in the browser console, I can show you the recommendation scores being calculated - for example, this service has a score of 4 out of 13, based on its high rating."

## DEMO STEP 2: Set User Interests (1 minute)
**Action:** Navigate to user profile page, click to add interests, select "gym" and "spa" categories, save.

**Expected:** UserInterest records are created in the database.

**What to say:** "Now let's set some user interests. I'll go to the profile page and select that I'm interested in gyms and spas. This creates UserInterest records in our PostgreSQL database, which will now give these categories a +5 weight in our scoring formula."

## DEMO STEP 3: View Recommendations Change (2 minutes)
**Action:** Return to homepage, click the "Refresh" button in the RecommendationSection.

**Expected:** Cards now show green "Matches your interest in gym" tags, and scores are higher (like 10/13).

**What to say:** "After setting interests, let's refresh the recommendations. Notice how the cards now show green tags saying 'Matches your interest in gym' - that's our interest matching factor worth 5 points. You can see the recommendation score progress bar on each card - this one now has 10 out of 13 points. Our scoring formula is: Interest Match (5) + Location Proximity (3) + Rating Bonus (2) + Trending Bonus (2) + Recent Activity (1) = maximum 13 points."

## DEMO STEP 4: Location-Based Recommendations (1 minute)
**Action:** Click "Allow" when browser asks for location permission.

**Expected:** Some cards show blue "Nearby (X km)" tags.

**What to say:** "Now let's enable location services. When the browser asks for permission, I'll allow it. Our system uses the Haversine formula to calculate distances on Earth's curved surface - much more accurate than straight-line distance. Services within 10km get a +3 proximity bonus, shown as blue tags."

## DEMO STEP 5: Show Unit Tests (1 minute)
**Action:** Open terminal, run: `npx jest --testPathPattern=RecommendationService --verbose`

**Expected:** Terminal shows "PASS src/tests/RecommendationService.test.ts" with "17 passed".

**What to say:** "To prove our algorithm works correctly, I wrote comprehensive unit tests. Let me run them now. As you can see, all 17 tests pass, including tests for each scoring factor, distance calculation, and cold-start logic. This gives us confidence that the algorithm behaves as designed."

## DEMO STEP 6: Show RecommendationLog (1 minute)
**Action:** Open database viewer (like pgAdmin or terminal psql), query: `SELECT * FROM recommendation_logs LIMIT 5;`

**Expected:** Shows rows with userId, serviceId, score, scoreBreakdown JSON, and reasons.

**What to say:** "Finally, let's look at our analytics. Every recommendation is logged in the recommendation_logs table. Here you can see the breakdown of how each score was calculated - which factors contributed points. This data helps us understand user behavior and improve the algorithm over time."

## PROFESSOR QUESTIONS (Prepare answers for these)

**Q1: "Why did you choose this algorithm over collaborative filtering?"**  
"Collaborative filtering requires a large user base and historical data to work well, which isn't suitable for a diploma project with limited users. It also suffers from the cold-start problem for new users. My hybrid content-based approach works immediately with user interests and doesn't need other users' data."

**Q2: "What is the maximum possible score and why 13?"**  
"The maximum score is 13, calculated as: Interest Match (5) + Location Proximity (3) + Rating Bonus (2) + Trending Bonus (2) + Recent Activity (1). These weights reflect the importance of each factor - user interests are most important, followed by location, then quality indicators."

**Q3: "How does your system handle new users with no data?"**  
"For cold-start users, the system falls back to popularity-based recommendations, showing the highest-rated services sorted by rating then review count. As users interact with the system, recommendations become more personalized through accumulated activity data."

**Q4: "What is the time complexity of your recommendation engine?"**  
"The algorithm has O(n) time complexity where n is the number of services. It processes each service once to calculate scores, using batch processing of 100 services at a time to manage memory efficiently."

**Q5: "How would you scale this to 1 million users?"**  
"I'd implement Redis caching for user profiles and trending services, add pre-computed user interest indexes, and use distributed processing. The database queries could be optimized with better indexing on user activity timestamps."

**Q6: "Why Haversine formula for distance calculation?"**  
"Haversine calculates the great-circle distance between points on Earth's spherical surface, providing accurate geographic distances. Euclidean distance assumes a flat plane and becomes increasingly inaccurate for real-world coordinates, especially across longitudes."

**Q7: "How did you validate your algorithm is correct?"**  
"I wrote 17 comprehensive unit tests covering all scoring factors, distance calculations, and edge cases. The tests mock the database layer and verify exact score calculations. All tests pass, proving the algorithm logic is correct."

**Q8: "What would you improve if you had more time?"**  
"I'd add A/B testing infrastructure to evaluate different scoring weights, implement machine learning models for better personalization, add real-time WebSocket updates for dynamic recommendations, and build a Redis caching layer for better performance."

## CLOSING STATEMENT (30 seconds)
"Thank you for your attention. This project demonstrates how modern web technologies can solve real-world problems through intelligent algorithms. The system successfully provides personalized service recommendations while handling edge cases like new users. I'm proud of building a production-ready application with proper testing, error handling, and scalable architecture."</content>
<parameter name="filePath">c:\Users\user\Documents\Telfresh\DEMO_SCRIPT.md