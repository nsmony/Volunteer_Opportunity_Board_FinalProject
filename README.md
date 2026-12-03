# Volunteer Opportunity Board

A full-stack Express, EJS, and MySQL website for browsing, posting, editing, and deleting community volunteer opportunities.

## Team Members

- Nhen Sophamony
- Keatha Mesa
- Diep Thavy
- Ngunsreang Vichra
- Khon Davy

## Team Responsibilities

| Member | What they build end to end |
| --- | --- |
| Diep Thavy: Accounts | Register with duplicate checks and bcrypt password hashing; log in; log out; maintain the session user; provide login and registration views; validate account input; and create the demo account |
| Keatha Mesa: Browse and View | List and detail pages; 404 handling for missing records; keyword search across title, description, and location; category filtering; opportunity cards, search form, empty-result messages, placeholder images, and ID validation |
| Khon Davy: Create and Upload | Create route and SQL insert; opportunity validation; form view and validation errors; JPEG/PNG image uploads through Multer; the 2 MB limit; and generated image filenames |
| Ngunsreang Vichra: Edit, Delete, and Mine | Edit route using the M3 form and upload handling; delete route with confirmation; ownership checks; `AND user_id = ?` update/delete SQL; and the My Opportunities page |
| Nhen Sophamony: Setup and Shared UI | Database schema and seed data; Express and database setup; shared layout, navbar, and footer; flash messages; base CSS; error handling; and 404/error pages |

## Technology Stack

- Node.js and Express 5
- EJS templates
- MySQL 8 (or a compatible MySQL server)
- `mysql2`, `express-session`, `bcrypt`, and `multer`

## Features

- Register and log in with a username or email address
- Browse volunteer opportunities with numbered pagination
- Search by title, description, or location
- Filter opportunities by category
- View opportunity details and the account that posted each opportunity
- Post opportunities with a title, description, location, category, status, and optional JPEG or PNG image
- View, edit, or delete only the opportunities owned by the logged-in user
- JWT access and refresh tokens stored in HttpOnly cookies
- Session-based flash messages and validation feedback
- Responsive shared navigation and opportunity cards

## Prerequisites

Install the following locally:

1. **Node.js 18 or newer** and npm
2. **MySQL Server 8.0 or newer** (MySQL 5.7 may work, but 8.0 is recommended)
3. A MySQL client such as MySQL Workbench or the `mysql` command-line tool

Verify the tools in PowerShell:

```powershell
node --version
npm --version
mysql --version
```

## Setup and Run Locally

Run all commands below from the project root:

### 1. Install dependencies

```powershell
npm install
```

### 2. Create the environment file

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Update `.env` with the local MySQL account and three different random secrets:

```dotenv
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=volunteer_board
SESSION_SECRET=replace_with_a_random_private_value
ACCESS_TOKEN_SECRET=
REFRESH_TOKEN_SECRET=
```

Generate three different secrets with the command below for `SESSION_SECRET`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET`. The app will not start until both token secrets are at least 32 characters:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The access token expires after 15 minutes; the refresh token expires after 7 days and is rotated and stored as a hash in MySQL. `DB_PORT` is optional because the application defaults to `3306`.

### 3. Set up the database

The schema creates the `volunteer_board` database and its tables. Make sure MySQL is running, then run:

```powershell
mysql -u root -p < database/schema.sql
```

For an existing database, do not rerun `schema.sql` because it drops existing tables. Apply the refresh-token migration instead:

```powershell
mysql -u root -p volunteer_board < database/migrations/001_refresh_tokens.sql
```

The migration is safe to run on a fresh setup too. Enter the MySQL password when prompted, then load the sample users, categories, and opportunities:

```powershell
mysql -u root -p < database/seed.sql
```

To reset the database and seed data with MySQL Workbench instead:

1. Open `database/schema.sql`.
2. Execute the entire script.
3. Open `database/seed.sql`.
4. Execute the entire script.

The seed script intentionally clears and reloads demo data, including refresh tokens. Run it only when a clean demo dataset is desired.

### 4. Start the website

Production-style start:

```powershell
npm start
```

Development mode with automatic restarts:

```powershell
npm run dev
```

Open <http://localhost:3000>.

The server logs `MySQL connected` when it successfully reaches the database. If it reports `MySQL connection FAILED`, verify MySQL is running and check `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `.env`.

## Demo Accounts

The seed script creates two ready-to-use accounts. The password is the same for both:

| Username | Email | Password |
| --- | --- | --- |
| `demo_alice` | `alice@example.com` | `Password123` |
| `demo_bob` | `bob@example.com` | `Password123` |

Sign in through **Login** using either the username or email address. The accounts demonstrate ownership:

- `demo_alice` owns the Alice-posted opportunities
- `demo_bob` owns the Bob-posted opportunities

Users can edit and delete only their own opportunities. The accounts are for local demonstration and are not suitable for production use.

If the seed script was not run or the demo account is missing, use the demo account helper after the schema exists:

```powershell
npm run create-demo-user
```

This script creates `demo_alice` only and reports if the account already exists.

## Demo Walkthrough

1. Open <http://localhost:3000>.
2. Browse or search the seeded opportunities.
3. Open an opportunity to view its details.
4. Log in as `demo_alice` or `demo_bob`.
5. Create a new opportunity and optionally upload a JPEG or PNG image.
6. Open **My Opportunities** to edit or delete owned records.
7. Log out, then register a new account to verify account creation and ownership.

## Project Structure

```text
app.js                         Express entry point
db.js                          MySQL connection pool
database/schema.sql            Database and table creation
database/migrations/            Existing-database migrations
database/seed.sql              Demo accounts and sample data
modules/accounts/              Registration, login, and logout
modules/browse/                Opportunity list, search, and detail
modules/create/                Create opportunity
modules/manage/                Edit, delete, and "My Opportunities"
middleware/                    Authentication, validation, and image upload handling
views/                         EJS templates
public/                        Browser CSS and public assets
uploads/                       Locally uploaded images
scripts/createDemoUser.js      Demo account helper
```

## Known Limitations

- This project is intended for local development, not deployment to a production environment.
- Express sessions use the default in-memory store for flash messages only; authentication uses JWT cookies and refresh-token hashes stored in MySQL.
- There are no production-grade security settings, HTTPS, password-reset, email-verification, or account-recovery features.
- There are no administrator roles or moderation tools.
- There is no in-app volunteer signup or application workflow.
- Uploaded images are limited to JPEG or PNG and 2 MB per image.
- Opportunities do not support geolocation/map features.
- The seed script destructive-clears all current seed-managed user, category, and opportunity data.
- Browsing, searching, and category filtering are covered by the application code, but no automated test suite or test script is included.