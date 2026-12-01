# White & Gold AI Solutions – Leads API

A REST API for managing real estate leads, built using Next.js, TypeScript and Supabase PostgreSQL.

## Live API

**Base URL:** https://leads-api-six.vercel.app

All API requests require authentication using the `x-api-key` header.

## Tech Stack

- Next.js (App Router)
- TypeScript
- Supabase (PostgreSQL)
- Node.js
- libphonenumber-js
- Vercel

## Features

- Create and retrieve real estate leads.
- Retrieve individual leads by ID.
- Filter leads by status and source.
- Pagination with a maximum of 100 records per request.
- Update lead status and add notes.
- API key authentication.
- Canadian phone number validation and normalization.
- Duplicate phone number protection.
- Supabase Row Level Security (RLS).

## API Endpoints

All requests require:

`x-api-key: YOUR_API_KEY`

### 1. Create a Lead

**POST** `/api/leads`

Example request:

```json
{
  "name": "John Smith",
  "phone": "+14165550123",
  "email": "john@example.com",
  "source": "website",
  "budget": 250000,
  "looking_for": "2-bedroom apartment"
}
```

Example success response (HTTP 201):

```json
{
  "success": true,
  "message": "Lead created successfully",
  "data": {
    "id": "YOUR_LEAD_ID",
    "name": "John Smith",
    "status": "new"
  }
}
```

The API automatically assigns the initial status and timestamps.

### 2. Retrieve All Leads

**GET** `/api/leads`

Optional query parameters:

- `status`: Filter by lead status.
- `source`: Filter by lead source.
- `page`: Page number (default: 1).
- `limit`: Records per page (default: 10, maximum: 100).

Example:

`GET /api/leads?status=new&source=website&page=1&limit=10`

The response includes lead records and pagination information:

- currentPage
- limit
- totalRecords
- totalPages
- hasNextPage
- hasPreviousPage

### 3. Retrieve a Lead by ID

**GET** `/api/leads/:id`

Example:

`GET /api/leads/YOUR_LEAD_ID`

Returns the requested lead if it exists. Returns HTTP 404 if the lead is not found.

### 4. Update a Lead or Add a Note

**PATCH** `/api/leads/:id`

Example request to update status:

```json
{
  "status": "contacted",
  "note": "Initial follow-up completed."
}
```

A note can also be added without changing the status:

```json
{
  "note": "Customer requested another callback."
}
```

The API updates the lead and stores notes in the separate `lead_notes` table.

## Validation Rules

- Name, phone and source are required.
- Email must be valid when provided.
- Phone numbers must be valid Canadian numbers.
- Source must be one of: `website`, `instagram`, `facebook`, `phone`, `referral`.
- Budget must be a non-negative number when provided.
- Status is assigned by the API when a lead is created.

## Filtering and Pagination

Examples:

- `/api/leads?status=new`
- `/api/leads?source=website`
- `/api/leads?page=1&limit=10`
- `/api/leads?status=new&source=website&page=1&limit=10`

Default page size: 10  
Maximum page size: 100

Invalid pagination values or unsupported filters return HTTP 400.

## Lead Status Rules

Allowed status transitions:

- `new` → `contacted`
- `contacted` → `qualified` or `closed_lost`
- `qualified` → `closed_won` or `closed_lost`
- `closed_won` and `closed_lost` are terminal statuses.

Invalid status transitions are rejected with HTTP 400.

## Duplicate Handling

Phone numbers are validated and normalized to Canadian international format (E.164).

Duplicate phone numbers are rejected with HTTP 409 Conflict. A unique database index provides additional protection against duplicate records.

## Error Handling

| HTTP Status | Description |
|---|---|
| 400 | Invalid input, filter or status transition |
| 401 | Missing or invalid API key |
| 404 | Lead not found |
| 409 | Duplicate phone number |
| 500 | Internal server error |

## Local Setup

### Prerequisites

- Node.js
- npm
- Supabase account
- Git

### Installation

1. Clone the repository:

   `git clone https://github.com/techchandan09-Alpha/leads-api`

2. Navigate into the project:

   `cd leads-api`

3. Install dependencies:

   `npm install`

4. Create `.env.local` in the project root using `.env.example` as a reference.

5. Configure the following environment variables:

   ```env
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_SECRET_KEY=your_supabase_secret_key
   API_KEY=your_private_api_key
   ```

6. Make sure the Supabase database schema has been applied using `supabase/schema.sql`.

7. Start the development server:

   `npm run dev`

8. Open:

   `http://localhost:3000`

**Important:** Never commit `.env.local` or expose your API key or Supabase secret key.

## Database Structure

The project uses Supabase PostgreSQL with two tables:

**leads**
- Stores lead information, contact details, budget, source and status.
- Includes automatically generated timestamps.

**lead_notes**
- Stores notes associated with individual leads.
- References the leads table through `lead_id`.

Database schema, indexes and security configuration are included in `supabase/schema.sql`.

Row Level Security is enabled, and direct access through public client roles is restricted. Database operations are performed through the server-side API.

## Testing

The API was tested locally and on the live Vercel deployment.

Tested scenarios include:

- Successful lead creation (201).
- Successful lead retrieval (200).
- Successful lead update and note creation (200).
- Filtering and pagination.
- Invalid status filter (400).
- Invalid pagination (400).
- Missing API key (401).
- Incorrect API key (401).
- Duplicate phone number (409).
- Invalid status transition (400).

## AI Usage

AI assistance was used during development for understanding API implementation, code guidance, debugging and troubleshooting.

One issue occurred during live testing: an initial PowerShell `curl.exe` command was incorrectly parsed, resulting in malformed requests. The issue was corrected by using PowerShell-native JSON construction and `Invoke-RestMethod`. API key configuration was also checked and corrected before successful live testing.

All major API operations and failure cases were manually tested against the deployed application.

## Future Improvements

- Automated unit and integration tests.
- Database transactions for atomic status updates and note creation.
- Rate limiting and stronger abuse protection.
- Improved monitoring and structured logging.
- Better handling of concurrent updates.
