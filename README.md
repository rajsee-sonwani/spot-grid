# Spot Grid 🚗✨

**Spot Grid** is a next-generation, AI-powered smart city parking platform. It is a personal project, designed and built by me. It connects drivers, parking lot operators, and city authorities into a single, cohesive, real-time ecosystem.

## 🌟 Key Features

1. **Consumer App**: Find nearby parking lots via an interactive map, get AI-powered recommendations, book slots, pay securely, and scan QR codes to enter.
2. **Operator Dashboard**: A B2B portal for parking lot owners to monitor live revenue, active bookings, and AI demand forecasts.
3. **City Authority Dashboard**: A high-level executive dashboard for municipal officials to track city-wide mobility KPIs, parking violations, and export reports.
4. **AI Computer Vision**: Simulates live camera feeds detecting vehicle entry/exit, publishing real-time occupancy updates via Redis Pub/Sub.
5. **Real-time WebSockets**: Instant UI updates across all applications without page reloads whenever a parking spot changes state.

## 🏗️ Architecture

Spot Grid utilizes a **polyglot microservices architecture**:

- **Frontend**: React + TypeScript + Vite + TailwindCSS + Recharts
- **API Gateway**: Spring Cloud Gateway (Java)
- **Microservices** (Spring Boot 3 / Java 21):
  - `auth-service`
  - `parking-service` (PostGIS Geospatial queries)
  - `booking-service`
  - `payment-service` (Mock Stripe integration)
  - `notification-service` (Spring WebSockets + Mock Twilio)
  - `admin-service`
  - `analytics-service`
- **AI Service** (Python 3 / FastAPI): Handles mock computer vision and ML predictive demand forecasting.
- **Infrastructure**: PostgreSQL (with PostGIS), Redis (for Pub/Sub caching), Flyway (for schema migrations).

---

## 🚀 How to Run Locally

### 1. Prerequisites
- **Java 21**
- **Node.js** (v18+)
- **Python 3.9+**
- **Docker & Docker Compose**

### 2. Start the Infrastructure (Database & Redis)
Open a terminal in the `backend` directory:
```bash
cd backend
docker-compose up -d
```
*Wait a few seconds for Postgres and Redis to initialize.*

### 3. Start the Java Microservices
You need to start the API Gateway and the required microservices. In separate terminal tabs, run the following from within each service's directory (e.g., `backend/gateway-service`, `backend/parking-service`, etc.):
```bash
./mvnw spring-boot:run
```
*(On Windows, use `mvnw.cmd spring-boot:run`)*

**Ensure at least the following are running:**
- `gateway-service` (Port 8080)
- `parking-service` (Port 8082)
- `booking-service` (Port 8083)
- `payment-service` (Port 8084)
- `notification-service` (Port 8085)
- `admin-service` (Port 8086)
- `analytics-service` (Port 8088)

### 4. Start the Python AI Service
In a new terminal, navigate to the AI service:
```bash
cd backend/ai-service
pip install -r requirements.txt
python main.py
```
*(Runs on Port 8087)*

### 5. Start the React Frontend
In a new terminal, navigate to the frontend:
```bash
cd frontend
npm install
npm run dev
```

---

## 📱 Application Portals

Once everything is running, access the portals via your browser:

1. **Consumer App:** `http://localhost:5173/`
2. **Operator Dashboard:** `http://localhost:5173/operator`
3. **City Authority Dashboard:** `http://localhost:5173/city`

### Demoing Real-Time AI
To test the real-time WebSocket architecture:
1. Open the **Operator Dashboard**.
2. Click the **"Simulate AI Camera"** button.
3. Watch the UI instantly flash a live update notification, proving the Python API successfully published to Redis, the Java Notification service picked it up, and the React frontend received it over the WebSocket!

---
*A personal project, built with ❤️.*
