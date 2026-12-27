# Krikbuzz Live – System Architecture

## 1. Project Overview

Krikbuzz Live is a mobile-first, real-time cricket match centre designed to provide live match updates and interactive fan engagement.

The platform supports live scoreboards, ball-by-ball commentary, over performance analytics, predictions, leaderboards, fan chat, and an AI-powered cricket assistant.

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Real-time Communication | WebSocket |
| Authentication | JWT, bcrypt |
| AI Integration | Google Gemini API |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |

## 3. High-Level Architecture

```mermaid
flowchart TB
    U[Fan / Admin]
    FE[React Frontend - Vercel]
    API[Express REST API - Render]
    WS[WebSocket Hub]
    AUTH[Authentication and RBAC]
    DB[(MongoDB Atlas)]
    AI[Google Gemini API]

    U --> FE
    FE -->|HTTP requests| API
    FE <-->|Live updates| WS
    API --> AUTH
    API --> DB
    WS --> DB
    API --> AI
    WS --> AI
    AI --> API
    AI --> WS
```

## 4. Frontend Architecture

The React frontend is responsible for rendering the match centre and handling user interactions.

Main modules:

- **Authentication:** Login, signup, email verification, password recovery and profile management.
- **Match Centre:** Live scoreboard, innings information and ball-by-ball updates.
- **Over Performance:** Over-by-over runs, wickets and delivery analytics.
- **Predictions:** Fan predictions for upcoming overs.
- **Leaderboard:** Displays prediction performance and rankings.
- **Fan Chat:** Real-time match discussion.
- **Ask the Match:** Cricket-focused AI question-answering interface.

The frontend communicates with the backend through REST APIs and WebSockets.

## 5. Backend Architecture

The backend follows a modular Express.js architecture.

Main components:

- **Controllers:** Handle incoming requests and business operations.
- **Routes:** Define REST API endpoints.
- **Middleware:** Handle JWT authentication, authorization and request processing.
- **Models:** Define MongoDB schemas using Mongoose.
- **Services:** Implement match lifecycle, email verification, AI integration and other business logic.
- **WebSocket Hub:** Manages live match connections, delivery broadcasts and missed-delivery replay.

### Authentication and Authorization

- Passwords are hashed using bcrypt.
- JWT tokens are used for authenticated requests.
- Protected routes validate the Bearer token.
- Role-based authorization separates ADMIN and USER permissions.
- Admin-only match simulation is enforced on the backend.

## 6. Database Design

MongoDB Atlas provides persistent storage.

Main data models:

| Model | Responsibility |
|---|---|
| User | User accounts, credentials and roles |
| Match | Match information and lifecycle |
| Innings | Innings score, wickets, batting and bowling information |
| Ball | Individual delivery details and sequence numbers |
| ChatMessage | Stored fan chat messages |
| Prediction | User predictions and prediction results |
| AIConversation | Stored Ask the Match conversations |

### Ball Sequence Management

Each delivery receives an increasing sequence number.

The sequence number supports:

- Ordering deliveries correctly.
- Identifying missed deliveries.
- Replaying deliveries after reconnection.
- Preventing duplicate or out-of-order live updates.

## 7. Real-Time WebSocket Architecture

The WebSocket hub provides real-time match updates.

### Delivery Flow

1. The simulator or authorized admin records a delivery.
2. The backend validates the delivery.
3. The delivery and sequence number are saved to MongoDB.
4. The committed delivery is broadcast to connected clients.
5. Connected clients process deliveries in sequence order.
6. Commentary updates can be broadcast separately.

### Reconnection and Replay

When a client reconnects, it sends its last received sequence number.

The backend retrieves stored deliveries with a greater sequence number, sorts them in ascending order and replays them.

New live deliveries and replayed deliveries pass through the same ordered delivery queue.

This helps clients recover missed deliveries without losing their sequence order.

## 8. Prediction System

Fans can predict the total runs scored in an over using three buckets:

- 0–5 runs
- 6–10 runs
- 11+ runs

The backend enforces prediction rules, including one prediction per user per over and locking predictions when the over starts.

Scoring:

- Exact prediction: 10 points.
- Adjacent prediction: 3 points.

The leaderboard reflects prediction performance.

## 9. AI Integration

Google Gemini API is integrated into the platform.

### AI Commentary

- Uses structured delivery information.
- Generates cricket commentary asynchronously.
- Does not block the live delivery broadcast.
- Uses fallback commentary when AI generation fails or is unavailable.

### Chat Moderation

- Checks messages for abusive or inappropriate content.
- Allows normal cricket discussions.
- Blocks messages identified as inappropriate.

### Ask the Match

- Accepts cricket-related questions.
- Uses match information retrieved from MongoDB.
- Provides general cricket knowledge answers.
- Is instructed to refuse unrelated questions and avoid inventing missing match information.

**Current limitation:** During final production testing, the Gemini API quota was exhausted. This temporarily affected live AI responses in Ask the Match. The application handles AI service unavailability gracefully.

## 10. Security Considerations

- Password hashing with bcrypt.
- JWT-based authentication.
- Role-based authorization.
- Protected administrative operations.
- Environment-based configuration for secrets.
- Input validation for API requests.
- Backend ownership and permission checks.
- Chat message validation and moderation.

## 11. Deployment Architecture

| Component | Deployment |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| AI Provider | Google Gemini API |

**Frontend:** https://krikbuzz-live-teal-five.vercel.app/

**Backend:** https://krikbuzz-backend-1x1z.onrender.com/

## 12. Engineering Trade-offs

- MongoDB was selected for flexible storage of match, innings and delivery documents.
- WebSockets provide low-latency live updates instead of repeatedly polling the backend.
- Persistent delivery sequence numbers support reconnect replay.
- AI commentary runs asynchronously so AI response time does not delay delivery broadcasting.
- Fallback commentary maintains the match experience when Gemini is unavailable.
- The current WebSocket implementation is designed for a single backend instance; cross-instance Redis Pub/Sub has not been implemented.

## 13. Future Improvements

- Redis Pub/Sub for multi-instance WebSocket scaling.
- More comprehensive pagination and replay monitoring.
- Stronger distributed chat rate limiting.
- Improved AI response evaluation and quota management.
- Push notifications for important match events.
- Offline scorecard support through PWA capabilities.