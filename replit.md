# Workspace

## Overview

College Mental Health Clinic Management System — a full-stack web app with role-based access control for college mental health clinics.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React + Vite (Tailwind CSS, shadcn/ui, wouter, react-query)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Auth**: express-session + bcryptjs
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (auth, users, patients, sessions)
│   └── clinic/             # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (seed.ts for initial data)
```

## Roles

- **Admin** (`admin@clinic.edu` / `admin123`): Full access — manage users, assign students/supervisors, view all patients and sessions
- **Supervisor** (`supervisor@clinic.edu` / `supervisor123`): View patients of their assigned students, add supervision comments to sessions
- **Student** (`student@clinic.edu` / `student123`): View assigned patients, create/update therapy session records

## Database Tables

- `users`: id, name, email, password_hash, role (admin/supervisor/student), supervisor_id, created_at
- `patients`: id, name, age, phone, student_id, supervisor_id, created_at
- `sessions`: id, patient_id, session_date, notes, next_session_date, supervision_comment, created_at

## API Routes

All routes under `/api`:
- `POST /auth/login` — login with email/password (sets session cookie)
- `POST /auth/logout` — clear session
- `GET /auth/me` — current user (requires auth)
- `GET/POST /users` — list/create users (admin only)
- `GET/PUT/DELETE /users/:id` — user CRUD (admin only)
- `GET /users/supervisors` — list supervisors
- `GET /users/students` — list students
- `GET/POST /patients` — list/create patients (scoped by role)
- `GET/PUT /patients/:id` — patient detail/update
- `GET/POST /patients/:id/sessions` — patient sessions
- `GET/PUT /sessions/:id` — session detail/update (student only for write)
- `POST /sessions/:id/comment` — add supervision comment (supervisor only)

## Access Control

Patient data visible only to: assigned student, supervisor assigned to that student, admin.

## Seed Script

Run `pnpm --filter @workspace/scripts run seed` to seed initial users and sample data.

## DB Migrations

Development: `pnpm --filter @workspace/db run push`
