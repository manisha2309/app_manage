# Applicant Management System

AI-powered recruitment platform with event-driven architecture.

## Project Structure

```
├── frontend/          # Next.js 14 application (App Router)
├── backend/           # NestJS application with microservices
├── shared/            # Shared types and utilities
└── docker-compose.yml # Docker orchestration
```

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: NestJS, PostgreSQL, Redis, RabbitMQ
- **AI/LLM**: LangChain, Llama 3.1 (via Groq/Together.ai)
- **Infrastructure**: Docker, Prisma ORM

## Getting Started

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start Docker services (PostgreSQL, Redis, RabbitMQ)
npm run docker:up

# Start development servers
npm run dev
```

### Environment Setup

Copy `.env.example` files in frontend and backend directories and configure:
- Database credentials
- LLM API keys
- Email service credentials
- Integration keys (Mattermost, Google Workspace)

## Development

- Frontend: http://localhost:3000
- Backend: http://localhost:4000
- API Docs: http://localhost:4000/api

## License

Private - All rights reserved
