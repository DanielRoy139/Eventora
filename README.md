# Eventora

**Smart Event Venue Booking & Management System** — PostgreSQL-backed

## Database Setup (Required)

### 1. Install PostgreSQL
Download from [postgresql.org](https://www.postgresql.org/download/) or use pgAdmin.

### 2. Create the database
Open **pgAdmin** or `psql` and run:

```sql
CREATE DATABASE eventora;
```

### 3. Configure connection
Copy `server/.env.example` to `server/.env` and update:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/eventora
```

### 4. Run migrations + seed data
```bash
cd eventora
npm run db:setup
```

This creates all tables and seeds 6 sample venues, catering, decoration, and demo users.

### 5. Start the app
```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000/api/health

## Adding 100+ Venues

**No code changes needed.** Use any of these:

### Option A — Business Dashboard
1. Login as `business@eventora.pk` / `password123`
2. Go to **Business → My Listings → Add Venue**
3. Fill the form — saves directly to PostgreSQL

### Option B — pgAdmin / SQL
```sql
INSERT INTO venues (business_id, name, venue_type, capacity, price_min, price_max, city, area)
VALUES (1, 'New Marriage Hall', 'Marriage Hall', 500, 400000, 800000, 'Karachi', 'DHA');
```

### Option B — Bulk import CSV
Use pgAdmin's Import/Export tool on the `venues` table.

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Customer | customer@eventora.pk | password123 |
| Business | business@eventora.pk | password123 |
| Admin | admin@eventora.pk | password123 |

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express, JWT
- **Database:** PostgreSQL (all data — no mock files)

## Project Structure

```
eventora/
├── client/          # React frontend (fetches from API)
├── server/          # Express API + PostgreSQL
│   └── db/          # pool, queries, migrate, seed
└── database/        # schema.sql
```
