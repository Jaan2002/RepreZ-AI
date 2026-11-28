# RepreZ-AI
### Your Business, Always Here!

<img width="1906" height="907" alt="Screenshot 2026-11-28 052632" src="https://github.com/user-attachments/assets/b2eddffd-348a-4ea9-99ca-f2d2408d1873" />

**An AI-Powered Virtual Business Representative for 24/7 Customer Engagement**

RepreZ-AI is an AI-powered virtual receptionist that helps small and local businesses answer customer queries, manage appointment bookings, and stay connected with customers around the clock — without requiring a dedicated receptionist or even an existing website.

**Live Demo:** https://reprez-frontend-277453064816.asia-south1.run.app

**Project Demo:** [Watch on YouTube](https://youtu.be/FSc-VBqk6Bc)

---

## The Problem

Small businesses such as cafés, salons, and local shops frequently miss customer inquiries because business owners cannot always be available to answer questions or manage bookings.

Traditional solutions often require additional staff, expensive websites, or complicated customer management systems.

Small businesses need an affordable and accessible way to stay connected with their customers.

## Our Solution

RepreZ-AI gives every business its own personalized AI representative.

Business owners can create an AI representative, train it using their business information, and share it with customers through a simple link or QR code.

Customers can interact with the representative to ask questions, explore business information, and request appointments — anytime, from anywhere.

**No dedicated receptionist. No complicated setup. Just an AI representative for your business.**

---

## Key Features

### AI-Powered Virtual Representative
- Personalized AI assistant for every business.
- Answers customer questions using business-specific knowledge.
- Provides conversational customer assistance.

### Business Knowledge Training
- Create and configure business representatives.
- Train AI using business information.
- Customize the representative's communication style and personality.

### Customer Interaction
- Interactive customer chat interface.
- Text-based conversations.
- Voice interaction support.
- Business-specific responses.

### Appointment and Booking Management
- Customer appointment booking workflow.
- Manage booking requests.
- Business owner booking dashboard.

### Business Owner Dashboard
- Manage AI representatives.
- Monitor customer interactions.
- Access booking information.
- Manage business settings and representative configurations.

### Shareable AI Representative
- Dedicated representative link for each business.
- Easy customer access without installing an application.
- Designed for sharing through websites, QR codes, and social platforms.

---

## Application Workflow

1. **Create:** A business owner creates a personalized AI representative.
2. **Train:** The owner provides business information to build its knowledge base.
3. **Configure:** The representative can be customized to match the business's communication style.
4. **Publish:** The business gets a shareable representative link.
5. **Connect:** Customers interact with the AI through text or voice.
6. **Manage:** Business owners manage bookings and customer interactions through their dashboard.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL, Supabase |
| Authentication | Supabase Auth |
| AI Integration | Google Gemini API |
| Deployment | Google Cloud Run |
| Version Control | Git, GitHub |

---

## System Architecture

RepreZ-AI follows a frontend-backend architecture:

- **Frontend:** Next.js application providing the business owner dashboard, training interface, and customer-facing representative.
- **Backend:** FastAPI handles business logic, authentication, AI interactions, customer sessions, and booking workflows.
- **Database:** Supabase PostgreSQL stores business representatives, knowledge entries, customer sessions, and related application data.
- **AI Layer:** Gemini API powers AI-driven customer conversations using business-specific information.
- **Cloud Infrastructure:** Google Cloud Run hosts the deployed application services.

---

## Live Application

Try RepreZ-AI:

**[Open RepreZ-AI Live Demo](https://reprez-frontend-277453064816.asia-south1.run.app)**

Explore the application by accessing a business representative and experiencing its customer interaction workflow.

---

## Local Setup

### Prerequisites

- Python 3.11+
- Node.js
- npm
- PostgreSQL / Supabase account
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/Jaan2002/RepreZ-AI.git
cd RepreZ-AI
```

### 2. Backend Setup

```bash
cd backend

python -m venv myenv
```

Activate the virtual environment.

**Windows:**

```bash
myenv\Scripts\activate
```

**Linux / macOS:**

```bash
source myenv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required backend environment variables.

Run database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend API documentation:

```text
http://localhost:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
```

Configure the required frontend environment variables in `.env.local`.

Start the development server:

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

---

## Environment Configuration

The application requires environment variables for database connectivity, authentication, AI integration, and frontend-backend communication.

Configure the required values in your local environment files.

Never commit API keys, database credentials, Supabase service-role keys, or other secrets to GitHub.

---

## Target Users

RepreZ-AI is designed for businesses that need accessible, always-available customer assistance:

- Cafés and restaurants
- Salons and beauty studios
- Local retail shops
- Small service-based businesses
- Appointment-based businesses

---

## Future Scope

Our vision is to make RepreZ-AI a complete AI-powered business communication platform.

Potential enhancements include:

- WhatsApp and website integrations.
- Multilingual AI conversations.
- Advanced voice-based interactions.
- Automated booking confirmations and reminders.
- Business analytics and customer insights.
- More advanced knowledge ingestion and retrieval.

---

## Our Vision

We believe every business deserves an intelligent digital presence, regardless of its size or technical resources.

RepreZ-AI aims to make AI-powered customer engagement accessible to small businesses, helping them save time, improve customer experiences, and never miss an opportunity to connect.

**RepreZ-AI — Every Business Deserves an AI Representative.**

---

## Developed By

**Jaanvi Kapoor**

GitHub: [@Jaan2002](https://github.com/Jaan2002)

---

*Built using Google Gemini AI, modern web technologies, and Google Cloud.*
