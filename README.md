# White & Gold AI Solutions – Leads API

A REST API for managing real estate leads, built using Next.js, TypeScript and Supabase.

## Tech Stack
- Next.js (App Router)
- TypeScript
- Supabase (PostgreSQL)
- Node.js
- libphonenumber-js

## Features
- Create new leads
- Retrieve all leads
- Retrieve individual leads by ID
- Filter leads by status and source
- Pagination (maximum 100 records per request)
- Update lead status
- Add notes to leads
- API key authentication
- Canadian phone number validation
- Duplicate phone number protection

## API Endpoints

All requests require the `x-api-key` header.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/leads` | Create a lead |
| GET | `/api/leads` | Retrieve all leads |
| GET | `/api/leads/:id` | Retrieve a lead by ID |
| PATCH | `/api/leads/:id` | Update status or add a note |

## Filtering and Pagination

Examples:

- `/api/leads?status=new`
- `/api/leads?source=website`
- `/api/leads?page=1&limit=10`
- `/api/leads?status=new&source=website&page=1&limit=10`

Default page size: 10  
Maximum page size: 100

## Lead Status Rules

- `new` → `contacted`
- `contacted` → `qualified` or `closed_lost`
- `qualified` → `closed_won` or `closed_lost`
- Closed statuses cannot be changed further.

## Duplicate Handling

Phone numbers are normalized to Canadian international format. Duplicate phone numbers are rejected with HTTP 409 Conflict. A unique database index provides additional protection.

## Error Handling

- 400 – Invalid input
- 401 – Missing or invalid API key
- 404 – Lead not found
- 409 – Duplicate phone number
- 500 – Internal server error

## Local Setup

1. Clone this repository.
2. Install dependencies:

   `npm install`

3. Create `.env.local` using `.env.example` as a template.
4. Add your Supabase URL, Supabase secret key and API key.
5. Start the development server:

   `npm run dev`

6. Open `http://localhost:3000`.

## Security

API keys and Supabase credentials are stored in environment variables and must never be committed to GitHub.

## Database

Supabase PostgreSQL is used to store leads and lead notes. Database schema and security setup are documented in the repository.

## AI Usage

AI assistance was used during development for guidance, code explanations, debugging and implementation support. The generated code was tested and adjusted during development.

## Future Improvements

- Automated unit and integration tests
- Atomic transactions for status updates and notes
- Better rate limiting
- Improved API monitoring and logging
- Stronger concurrent update handling
