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
| Diep Thavy: Accounts | Register with duplicate checks and bcrypt password hashing; log in and log out with JWT access and refresh tokens; provide login and registration views; validate account input; and create the demo account |
| Keatha Mesa: Browse and View | List and detail pages; 404 handling for missing records; keyword search across title, description, and location; category filtering; opportunity cards, search form, empty-result messages, placeholder images, and ID validation |
| Khon Davy: Create and Upload | Create route and SQL insert; opportunity validation; form view and validation errors; required JPEG/PNG cover image uploads through Multer; the 2 MB limit; and generated image filenames |
| Ngunsreang Vichra: Edit, Delete, and Mine | Edit route using the M3 form and upload handling; delete route with confirmation; ownership checks; `AND user_id = ?` update/delete SQL; and the My Opportunities page |
| Nhen Sophamony: Setup and Shared UI | Database schema and seed data; Express and database setup; shared layout, navbar, and footer; flash messages; base CSS; error handling; and 404/error pages, pagination feature, testing |

## Technology Stack

- Node.js 18 or newer and Express 5
- EJS templates
- MySQL 8 (or a compatible MySQL server)
- `mysql2` for database access, `bcrypt` for password hashing, and `jsonwebtoken` for JWT authentication
- `cookie-parser` and `express-session` for auth cookies and flash messages
- `multer` for image uploads and `dotenv` for local environment configuration
- Node's built-in `node:test` and Fetch API for the web smoke tests

## Features

- Register and log in with a username or email address
- Validate usernames, email addresses, and passwords; reject duplicate usernames and emails
- Issue short-lived JWT access tokens and rotating refresh tokens in HttpOnly cookies; store refresh-token hashes in MySQL
- Browse volunteer opportunities with numbered pagination
- Search by title, description, or location
- Filter opportunities by category
- View opportunity details and the account that posted each opportunity
- Post opportunities with a title, description, location, category, status, and required JPEG or PNG cover image
- Edit opportunities while retaining their current image, or upload a replacement
- View, edit, or delete only the opportunities owned by the logged-in user
- Session-based flash messages and validation feedback
- Responsive shared navigation, opportunity cards, and an empty state for accounts without posts
- Custom 404 and error pages with sanitized error messages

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

Run commands from the **project root**—the folder containing `package.json`. Open PowerShell or Command Prompt (`cmd.exe`) in that folder. The database examples below include the command for each shell.

### 1. Install dependencies

```powershell
npm install
```

### 2. Create the environment file

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Update `.env` with the local MySQL account. The secret values below are placeholders from `.env.example`; replace each with a different random secret:

```dotenv
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=volunteer_board
SESSION_SECRET=change_this_secret
ACCESS_TOKEN_SECRET=change_this_access_token_secret
REFRESH_TOKEN_SECRET=change_this_refresh_token_secret
```

Generate a secret with the command below, and run it three times so `SESSION_SECRET`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET` all have different values. The access and refresh token secrets must each be at least 32 bytes or the app will not start. Set a strong, unique session secret too.

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The access token expires after 15 minutes; the refresh token expires after 1 day and is rotated and stored as a hash in MySQL. `DB_PORT` is optional because the application defaults to `3306`.

### 3. Set up the database

The schema creates the `volunteer_board` database and its tables. Make sure MySQL is running, then run the command for your shell:

```powershell
Get-Content .\database\schema.sql | mysql -u root -p
```

In Command Prompt (`cmd.exe`), use:

```cmd
mysql -u root -p < database\schema.sql
```

For an existing database, do not rerun `schema.sql` because it drops existing tables. Apply the refresh-token migration instead:

```powershell
Get-Content .\database\migrations\001_refresh_tokens.sql | mysql -u root -p volunteer_board
```

In Command Prompt (`cmd.exe`), use:

```cmd
mysql -u root -p volunteer_board < database\migrations\001_refresh_tokens.sql
```

The migration is safe to run on a fresh setup too. Enter the MySQL password when prompted, then load the sample users, categories, and opportunities:

```powershell
Get-Content .\database\seed.sql | mysql -u root -p
```

In Command Prompt (`cmd.exe`), use:

```cmd
mysql -u root -p < database\seed.sql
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

With the website running and the database set up, run the web smoke tests from another terminal:

```powershell
npm run test:web
```

The tests check that the home page redirects to Browse, the Login and Register pages render, Browse loads, unauthenticated users are redirected from protected pages, and an empty login submission is rejected. They do not test successful login or posting an opportunity, and they do not create or delete database records.

The default test address is `http://localhost:3000`. To use another address, set `TEST_BASE_URL` before running the command:

```powershell
$env:TEST_BASE_URL = "http://localhost:3001"
npm run test:web
```

The error-handler unit tests run without the website or database:

```powershell
node --test test/errorHandler.test.js
```

They verify that valid HTTP error statuses are preserved, internal error details are not shown, invalid statuses become 500 responses, and a plain-text fallback is sent if rendering the error page fails.

### Manual feature test record

These manual cases cover important workflows beyond the automated smoke tests. Record the actual result after running each case against a local test database. A missing Edit button is not a substitute for checking ownership: try opening the other user's edit URL directly to verify server-side access control.

| Test case | Steps | Expected result | Actual result / status |
| --- | --- | --- | --- |
| Signed-out access | Sign out, then open `/opportunities/mine` or `/opportunities/new`. | Redirected to `/login`; no opportunity data changes. | Success |
| Post without logging in | Sign out, then submit a `POST` request to `/opportunities`. | Redirected to `/login`; no opportunity is created. | Success |
| Successful registration | Register with a new username, email, and valid password. | Account is created and the user is redirected to Browse. | Success |
| Duplicate registration | Register using an existing username or email. | Registration is rejected with a clear error; no duplicate account is created. | Success |
| Successful login | Log in with a valid account, such as `demo_alice`. | User is redirected to Browse and sees authenticated navigation. | Success |
| Create with an image | Create an opportunity with a JPEG or PNG cover image under 2 MB. | Opportunity is saved and appears under My Opportunities. | Success |
| Create without an image | Submit a new opportunity without selecting a cover image. | Form reports that a cover image is required; no opportunity is created. | Success |
| Edit owned opportunity | Edit a test opportunity and save without replacing its image. | Changes are saved and the existing image is retained. | Success |
| Edit another user's opportunity | While signed in as one user, open another user's edit URL directly (the Edit button is not shown for another user's post). | Access is denied and the other user's opportunity remains unchanged. | Success |
| Delete owned opportunity | Delete a test opportunity and confirm the prompt. | Opportunity is removed and My Opportunities is shown. | Success |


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
5. Create a new opportunity and upload a required JPEG or PNG cover image.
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
test/web-smoke.test.js         HTTP smoke tests for the running website
test/errorHandler.test.js      Unit tests for global error handling
```

## Known Limitations

- This project is intended for local development, not deployment to a production environment.
- Express sessions use the default in-memory store for flash messages only; authentication uses JWT cookies and refresh-token hashes stored in MySQL.
- There are no production-grade security settings, HTTPS, password-reset, email-verification, or account-recovery features.
- There are no administrator roles or moderation tools.
- There is no in-app volunteer signup or application workflow.
- New opportunities require a JPEG or PNG cover image, limited to 2 MB. Existing images may be retained when editing.
- Opportunities do not support geolocation/map features.
- The seed script destructive-clears all current seed-managed user, category, and opportunity data.
- Automated testing covers HTTP smoke tests, global error-handler behavior, and login validation. Successful authentication, opportunity creation, editing, and deletion are not covered by automated tests.