# Telfresh Diagram Blueprint for draw.io

This document is a **high-detail visual blueprint** for building all main diagrams in draw.io:
- Use Case Diagram
- Class Diagram
- ERD Diagram
- Sequence Diagrams
- State Diagrams
- Activity Diagrams

It is designed for:
- **presentation-quality** diagrams
- **color-coordinated** grouping
- **consistent visual language**
- **easy import into draw.io manually**

---

# 1. Global Visual Style Guide

## 1.1 Overall look
Use a **modern, premium dashboard style**:
- clean white or very light gray canvas
- soft shadows
- rounded rectangles
- color-coded modules
- thick borders for major blocks
- minimal text inside shapes, but enough to be readable
- consistent icon use where possible

## 1.2 Recommended palette

### Core colors
- **Primary Blue**: `#2563EB`
- **Primary Navy**: `#1E3A8A`
- **Teal**: `#0F766E`
- **Emerald**: `#10B981`
- **Amber**: `#F59E0B`
- **Purple**: `#8B5CF6`
- **Rose**: `#F43F5E`
- **Slate**: `#334155`
- **Gray background**: `#F8FAFC`
- **Border gray**: `#CBD5E1`
- **Text dark**: `#0F172A`

### Meaning-based colors
- **Users / Customer flows** → Blue / Teal
- **Businessman flows** → Purple
- **Admin flows** → Rose / Red
- **System / Engine / automation** → Emerald / Amber
- **Database / storage** → Slate / Gray
- **Notifications** → Amber
- **Approval / risk / moderation** → Rose
- **Analytics** → Indigo / Blue

## 1.3 Shape style
For all diagrams:
- Use rounded rectangles for classes/modules
- Use stick figures or user icons for actors
- Use database cylinder for DB entities
- Use solid arrows for main flows
- Use dashed arrows for dependencies, include, extend, or optional relations
- Use bold title bars on major grouped areas

## 1.4 Typography
- Title: 18–22 pt bold
- Subtitles: 12–14 pt semibold
- Shape text: 10–12 pt
- Keep labels short but meaningful
- Use consistent English labels in diagrams, and add Mongolian notes if needed in subtitles

---

# 2. Diagram 1 — Use Case Diagram

## 2.1 Goal
Show who uses the system and what each actor can do.

## 2.2 Actors
Place actors on the left and right sides of the system boundary.

### Left side
- Guest
- User / Customer

### Right side
- Businessman
- Admin
- System / Recommendation Engine

## 2.3 System boundary
Create one big rounded rectangle in the center:
**Telfresh Smart Service Platform**

Use a light blue fill with navy border.

## 2.4 Main use case groups inside the boundary

### A. Authentication group
Color: blue
- Sign up
- Login
- Logout
- Verify role

### B. Discovery group
Color: teal
- Browse services
- Browse businesses
- Search services
- View service detail
- View business detail
- View recommendations

### C. Customer engagement group
Color: emerald
- Add to favorites
- Remove favorite
- Follow business
- Unfollow business
- Write review
- View notifications
- Track activity

### D. Booking group
Color: amber
- Create booking
- Cancel booking
- View bookings

### E. Business management group
Color: purple
- Create business
- Manage services
- Manage team members
- Manage work shifts
- Create promotions
- View segments
- View own businesses

### F. Admin group
Color: rose
- View dashboard stats
- Manage users
- Change user role
- Approve service
- Reject service
- Review admin requests
- View analytics

### G. Automation / engine group
Color: indigo or emerald
- Generate recommendations
- Log user activity
- Send service approval notifications
- Send promotion notifications

## 2.5 Connections
Use solid associations from actor to use case.

### Guest
- Browse services
- Browse businesses
- Search services
- View service detail
- View business detail
- Login
- Sign up

### User
- Login / Logout
- Search services
- View recommendations
- Add to favorites
- Remove favorite
- Follow / Unfollow business
- Write review
- Create booking
- Cancel booking
- View bookings
- View notifications
- Track activity

### Businessman
- Create business
- Manage services
- Manage team members
- Manage work shifts
- Create promotions
- View segments
- View own businesses

### Admin
- View dashboard stats
- Manage users
- Change user role
- Approve service
- Reject service
- Review admin requests
- View analytics

### System
- Generate recommendations
- Log user activity
- Send notifications

## 2.6 Optional include/extend relations
Use dashed arrows for these.

### Includes
- Create booking `includes` Select service
- Create booking `includes` Select date
- Create booking `includes` Select time
- Create booking `includes` Enter details
- Manage services `includes` Add service / Update service / Delete service
- Manage promotions `includes` Create / Update / Delete promotion

### Extends
- Login `extends` Verify role
- View business detail `extends` Follow business
- View service detail `extends` Favorite service
- View service detail `extends` Write review
- View notifications `extends` Mark as read

## 2.7 Draw.io layout suggestion
- Put actors on both sides
- Put system boundary in the middle
- Cluster use cases by color
- Put auth at top, discovery center-left, customer engagement center, business on right, admin bottom-right, automation bottom-center

---

# 3. Diagram 2 — Class Diagram

## 3.1 Goal
Show entity structure and relationships.

## 3.2 Layout strategy
Use 4 big bands horizontally:
1. Identity & Access
2. Business Domain
3. Engagement / Activity
4. Notifications / Analytics

Each class box should have:
- class name header
- fields
- relation labels on connectors

## 3.3 Class groups

---

## 3.3.1 Identity & Access
Color: blue

### User
Fields:
- id: uuid
- email: string
- name: string
- phone?: string
- avatar?: string
- password: string
- role: user | businessman | admin
- createdAt
- updatedAt

Relations:
- 1..* Booking
- 1..* Review
- 1..* Favorite
- 1..* UserInterest
- 1..* UserActivity
- 1..* CustomerFollowing
- 1..* AdminRequest
- 1..* Location

### AdminRequest
Fields:
- id
- userId
- type
- message
- status
- adminReply?
- createdAt

Relations:
- belongs to User

### UserInterest
Fields:
- id
- userId
- categoryId
- createdAt

Relations:
- User 1..* UserInterest
- Category 1..* UserInterest

---

## 3.3.2 Business Domain
Color: purple / navy

### Business
Fields:
- id
- ownerId
- name
- description?
- category?
- address
- city
- latitude?
- longitude?
- phone?
- employeesCount?
- googleMapsUrl?
- locationId
- createdAt
- updatedAt

Relations:
- Owner User
- Location
- 1..* Service
- 1..* Promotion
- 1..* TeamMember
- 1..* WorkShift
- 1..* CustomerFollowing
- 1..* PromotionNotification
- 1..* ServiceApprovalNotification

### Location
Fields:
- id
- name
- address
- city
- latitude?
- longitude?
- ownerId?
- createdAt
- updatedAt

Relations:
- Owner User
- 1..* Business
- 1..* Service

### Category
Fields:
- id
- name
- description?
- createdAt

Relations:
- 1..* Service
- 1..* UserInterest

### Service
Fields:
- id
- name
- description?
- price
- duration
- categoryId
- locationId
- businessId?
- isApproved
- approvedAt?
- approvedBy?
- photos?
- amenities?
- workingHours?
- address?
- phone?
- gallery?
- packages?
- staff?
- createdAt
- updatedAt

Relations:
- Category
- Location
- Business
- 1..* Booking
- 1..* Review
- 1..* Favorite
- 1..* RecommendationLog
- 1..* ServiceApprovalNotification

### TeamMember
Fields:
- id
- businessId
- name
- email
- phone?
- role
- permissionRole
- avatar?
- createdAt

Relations:
- Business
- 1..* WorkShift

### WorkShift
Fields:
- id
- teamMemberId
- businessId
- dayOfWeek
- startTime
- endTime
- weekStartDate
- totalHours
- createdAt

Relations:
- TeamMember
- Business

---

## 3.3.3 Engagement / Activity
Color: emerald / teal

### Booking
Fields:
- id
- userId
- serviceId
- bookingDate
- status
- notes?
- createdAt
- updatedAt

Relations:
- User
- Service

### Review
Fields:
- id
- userId
- serviceId
- rating
- comment?
- createdAt
- updatedAt

Relations:
- User
- Service

### Favorite
Fields:
- id
- userId
- serviceId
- createdAt

Relations:
- User
- Service

### CustomerFollowing
Fields:
- id
- customerId
- businessId
- followedAt

Relations:
- User
- Business

### UserActivity
Fields:
- id
- userId
- action
- entityType
- entityId
- metadata
- createdAt

Relations:
- User

### RecommendationLog
Fields:
- id
- userId
- serviceId
- score
- scoreBreakdown
- reason
- algorithmVersion
- clicked
- createdAt

Relations:
- User
- Service

---

## 3.3.4 Promotions & Notifications
Color: amber / rose

### Promotion
Fields:
- id
- businessId
- title
- description
- imageUrl?
- discountPercent?
- validUntil
- targetSegments
- reachCount
- status
- createdAt
- updatedAt

Relations:
- Business
- 1..* PromotionNotification

### PromotionNotification
Fields:
- id
- customerId
- businessId
- promotionId
- type
- title
- body
- imageUrl?
- isRead
- createdAt

Relations:
- User
- Business
- Promotion

### ServiceApprovalNotification
Fields:
- id
- customerId
- businessId
- serviceId
- type
- title
- body
- imageUrl?
- isRead
- createdAt

Relations:
- User
- Business
- Service

---

# 4. ERD Diagram

## 4.1 Goal
Show database tables, PK/FK, unique constraints.

## 4.2 Visual layout
Use a grid arrangement:
- top row: users, businesses, locations, categories
- middle row: services, bookings, reviews, favorites
- bottom row: promotions, notifications, analytics, requests, team

Use cylinder icons if possible for tables.

## 4.3 Table colors
- Users / access: blue
- Core business tables: purple
- Transaction tables: emerald
- Notification tables: amber
- Analytics tables: gray / indigo

## 4.4 PK/FK mapping

### users
PK: `id`

### businesses
PK: `id`
FK:
- `ownerId -> users.id`
- `locationId -> locations.id`

### locations
PK: `id`
FK:
- `ownerId -> users.id` optional

### categories
PK: `id`

### services
PK: `id`
FK:
- `categoryId -> categories.id`
- `locationId -> locations.id`
- `businessId -> businesses.id` optional

### bookings
PK: `id`
FK:
- `userId -> users.id`
- `serviceId -> services.id`

### reviews
PK: `id`
FK:
- `userId -> users.id`
- `serviceId -> services.id`

### favorites
PK: `id`
FK:
- `userId -> users.id`
- `serviceId -> services.id`

Unique:
- `(userId, serviceId)`

### customer_following
PK: `id`
FK:
- `customerId -> users.id`
- `businessId -> businesses.id`

Unique:
- `(customerId, businessId)`

### user_interests
PK: `id`
FK:
- `userId -> users.id`
- `categoryId -> categories.id`

Unique:
- `(userId, categoryId)`

### user_activities
PK: `id`
FK:
- `userId -> users.id` optional

### admin_requests
PK: `id`
FK:
- `userId -> users.id`

### promotions
PK: `id`
FK:
- `businessId -> businesses.id`

### promotion_notifications
PK: `id`
FK:
- `customerId -> users.id`
- `businessId -> businesses.id`
- `promotionId -> promotions.id`

Unique:
- `(customerId, promotionId)`

### service_approval_notifications
PK: `id`
FK:
- `customerId -> users.id`
- `businessId -> businesses.id`
- `serviceId -> services.id`

Unique:
- `(customerId, serviceId)`

### team_members
PK: `id`
FK:
- `businessId -> businesses.id`

### work_shifts
PK: `id`
FK:
- `teamMemberId -> team_members.id`
- `businessId -> businesses.id`

### recommendation_logs
PK: `id`
FK:
- `userId -> users.id`
- `serviceId -> services.id`

## 4.5 ERD connectors
Use crow’s foot notation:
- one-to-many = crow foot
- one-to-one = straight line with one
- many-to-many should be shown via junction tables:
  - user_interests
  - favorites
  - customer_following
  - promotion_notifications
  - service_approval_notifications

---

# 5. Sequence Diagrams

## 5.1 Recommended set
Create separate sequence diagrams for:
1. Login
2. Search services
3. Create booking
4. Add service by businessman
5. Admin approve service
6. Create promotion
7. Follow business
8. Add favorite
9. Submit review
10. Generate recommendation

---

## 5.2 Sequence Diagram Style
Each sequence diagram should use:
- vertical lifelines
- title bar at top
- horizontal message arrows
- activation bars on controller/service
- dashed arrows for responses
- use different colors for front-end / backend / database / external APIs

## 5.3 Color rules
- Frontend lifeline: blue
- API/controller: teal
- service layer: purple
- database: gray
- external service (Cloudinary, JWT): amber

---

## 5.4 Example — Create Booking sequence

### Lifelines
- User
- BookingPage (Frontend)
- Booking API
- BookingController
- BookingService
- Service repository / DB
- Booking table
- Frontend state refresh

### Flow
1. User selects service
2. User selects date
3. User selects time
4. User enters details
5. Frontend validates form
6. Frontend sends `POST /api/bookings`
7. BookingController receives request
8. BookingService validates slot availability
9. DB checks existing bookings
10. Booking row inserted
11. Response returned to frontend
12. Frontend updates state and navigates to bookings page

---

## 5.5 Example — Add Service sequence

### Lifelines
- Businessman
- ManageServicesPage
- serviceApi
- ServiceController
- Category repository
- Business repository
- Location repository
- Cloudinary
- Service table
- Admin notification service

### Flow
1. Businessman fills service form
2. Upload image
3. Frontend resolves category
4. `POST /api/services`
5. Controller verifies ownership
6. Controller resolves business/location
7. Controller resolves category
8. Upload photos/gallery
9. Create service with `isApproved = false`
10. Save service
11. Return service object
12. Frontend updates local state
13. Service approval notification later generated by admin approval flow

---

## 5.6 Example — Admin approve service sequence

### Lifelines
- Admin
- AdminPage
- Admin API
- AdminController
- Service table
- Notification service
- Customer notification table

### Flow
1. Admin opens pending services
2. Selects service
3. Clicks Approve
4. PUT `/api/admin/services/:id/approve`
5. Service marked approved
6. `approvedAt` and `approvedBy` set
7. Notification created for relevant customers
8. Public service list refreshes
9. UI updates

---

# 6. State Diagrams

## 6.1 Service state diagram

### States
- Draft / Created
- Pending Approval
- Approved
- Active
- Inactive
- Rejected

### Transitions
- Create service → Pending Approval
- Approve service → Approved / Active
- Reject service → Rejected
- Disable service → Inactive
- Re-submit service → Pending Approval

### Visual style
- use green for approved/active
- amber for pending
- rose for rejected
- gray for inactive

---

## 6.2 Booking state diagram

### States
- Pending
- Confirmed
- Completed
- Cancelled

### Transitions
- Create booking → Pending
- Confirm booking → Confirmed
- Finish service → Completed
- Cancel booking → Cancelled

Use:
- blue for pending
- emerald for confirmed
- gray for completed
- red for cancelled

---

## 6.3 AdminRequest state diagram

### States
- Pending
- Approved
- Rejected

### Transitions
- Submit request → Pending
- Admin approves → Approved
- Admin rejects → Rejected

Use:
- amber for pending
- green for approved
- rose for rejected

---

## 6.4 Promotion state diagram

### States
- Draft
- Active
- Paused
- Expired

### Transitions
- Create → Draft
- Publish → Active
- Pause → Paused
- Date limit reached → Expired

Use:
- gray for draft
- emerald for active
- amber for paused
- red for expired

---

## 6.5 Notification state diagram

### States
- Unread
- Read

### Transitions
- Create notification → Unread
- User opens / marks read → Read

Use:
- amber for unread
- slate for read

---

## 6.6 TeamMember state diagram

### States
- Active
- On Leave
- Inactive

Use:
- green for active
- amber for on leave
- gray for inactive

---

# 7. Activity Diagrams

## 7.1 General rules
Activity diagrams should use:
- start node (solid filled circle)
- action nodes (rounded rectangles)
- decision diamonds
- merge nodes
- end node (bullseye)

Add swimlanes for better quality:
- User
- Frontend
- Backend
- Database
- External Service

---

## 7.2 Booking activity

### Swimlanes
- Customer
- Frontend
- Backend
- DB

### Steps
1. Start
2. Search / open service detail
3. Select booking date
4. Select booking time
5. Enter personal details
6. Validate required data
7. Check login
8. If not logged in → redirect to login
9. Submit booking
10. Validate slot availability
11. Save booking
12. Show success message
13. Redirect to bookings page
14. End

### Decision nodes
- Is user logged in?
- Is date valid?
- Is time slot available?

---

## 7.3 Service creation activity

### Swimlanes
- Businessman
- Frontend
- Backend
- Cloudinary
- DB

### Steps
1. Start
2. Open manage services page
3. Click add service
4. Fill form
5. Upload image
6. Validate business ownership
7. Validate category
8. Validate duration
9. Upload media to Cloudinary
10. Save service with pending status
11. Return response
12. Update UI
13. End

### Decision nodes
- Is business owned by user?
- Is location UUID valid?
- Is category resolved?
- Is duration valid?

---

## 7.4 Admin approval activity

### Swimlanes
- Admin
- Frontend
- Backend
- DB
- Notification System

### Steps
1. Start
2. Admin opens pending services
3. Review service details
4. Approve or reject
5. Update service state
6. Save audit data
7. Generate notification if approved
8. Refresh list
9. End

---

## 7.5 Promotion delivery activity

### Swimlanes
- Businessman
- Backend
- DB
- Notification System
- Customer

### Steps
1. Start
2. Businessman creates promotion
3. Select target segments
4. Save promotion
5. Compute recipients
6. Create promotion notifications
7. Show unread notifications to customers
8. Customer opens notification
9. Mark as read
10. End

---

## 7.6 Recommendation flow activity

### Swimlanes
- User
- Frontend
- Recommendation Engine
- DB

### Steps
1. Start
2. User opens home page
3. Fetch favorites
4. Fetch interests
5. Fetch activity history
6. Fetch services
7. Score candidate services
8. Rank services
9. Persist recommendation logs
10. Render cards
11. End

---

# 8. Color-coded grouping for draw.io

## 8.1 Use case diagram colors
- Auth: blue
- Discovery: teal
- Engagement: emerald
- Booking: amber
- Business management: purple
- Admin: rose
- Automation: indigo

## 8.2 Class diagram colors
- Identity: blue
- Business/domain: purple
- Relations/activity: emerald
- Notifications: amber
- Analytics: slate / indigo

## 8.3 ERD colors
- Users/access: blue
- Businesses/services: purple
- Transactions: emerald
- Admin / notifications: amber / rose
- Analytics: gray

---

# 9. Recommended draw.io canvas layout

## 9.1 Use Case canvas
Landscape orientation
- actors left and right
- system in center
- grouped use case clusters by color

## 9.2 Class Diagram canvas
Landscape orientation
- top: identity classes
- center: business classes
- bottom: interaction/notification classes

## 9.3 ERD canvas
Wide grid layout
- users and business tables on top-left
- service tables center
- notification and analytics bottom

## 9.4 Sequence diagrams
Vertical orientation
- one scenario per page
- use swimlane-like lifelines

## 9.5 State diagrams
Single central state machine with horizontal flow

## 9.6 Activity diagrams
Use swimlanes horizontally, actions flowing left-to-right

---

# 10. Suggested labels for draw.io boxes

Use concise and consistent titles:

## Actors
- Guest
- Customer
- Businessman
- Admin
- System

## Core classes
- User
- Business
- Location
- Category
- Service
- Booking
- Review
- Favorite
- CustomerFollowing
- Promotion
- PromotionNotification
- ServiceApprovalNotification
- TeamMember
- WorkShift
- UserInterest
- UserActivity
- RecommendationLog
- AdminRequest

## Services / controllers
- AuthController
- ServiceController
- BookingController
- ReviewController
- FavoriteController
- PromotionController
- AdminController
- RecommendationController
- NotificationService
- BookingService
- BusinessOwnershipMiddleware

---

# 11. Diagram-specific polish tips

## 11.1 Use case
- put the most important use cases closest to actors
- avoid crossing lines
- group by business function
- use small icons if possible

## 11.2 Class diagram
- keep only meaningful fields
- avoid putting every frontend-only field
- emphasize FK fields and cardinality
- separate domain entities from controllers/services

## 11.3 ERD
- show exact PK/FK names
- include unique indexes as notes
- use one relation per line
- use junction tables clearly

## 11.4 Sequence
- keep message names verb-first
- example: `login()`, `createBooking()`, `approveService()`
- show error branches as alternate fragments if needed

## 11.5 State
- label transitions with actions
- avoid too many states in one diagram
- use only the lifecycle-relevant states

## 11.6 Activity
- make each step a real business action
- add decision diamonds
- keep the lane ownership clear

---

# 12. Best final diagram set for thesis / defense

If you need only the most important diagrams, create these 6:
1. Use Case Diagram
2. Class Diagram
3. ERD Diagram
4. Booking Sequence Diagram
5. Service Approval State Diagram
6. Booking Activity Diagram

If you need a stronger academic set, create 10:
1. Use Case
2. Class
3. ERD
4. Booking sequence
5. Login sequence
6. Add service sequence
7. Service state
8. Booking state
9. Promotion activity
10. Recommendation activity

---

# 13. One-sentence summary of the system

Telfresh is a multi-role service marketplace where customers search, book, favorite, review, and follow businesses, while business owners manage services, promotions, team and schedules, and admins approve services, handle requests, and monitor analytics.

---

# 14. Ready-to-use draw.io working order

Recommended build order:
1. Use Case Diagram
2. Class Diagram
3. ERD Diagram
4. Sequence diagrams
5. State diagrams
6. Activity diagrams

This order helps because:
- use case defines scope
- class diagram defines structure
- ERD defines database
- sequence shows runtime flow
- state shows lifecycle
- activity shows process logic

---

# 15. Final recommendation

For a polished result in draw.io:
- use a **single theme** across all diagrams
- keep all diagram titles in the same font
- use color consistently by role
- avoid mixing backend and frontend types in one class diagram unless needed
- if a field is legacy or ambiguous, hide it from the clean visual version and keep it only in notes

---

If needed, this blueprint can be converted next into:
- **draw.io import-ready XML structure**
- **Mermaid diagrams**
- **PlantUML diagrams**
- **presentation-ready Mongolian explanations for each diagram**
