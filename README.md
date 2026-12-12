# LabTrack

A MERN app for issuing and returning electronics lab components. It replaces the paper register: staff can see what is free, who holds what and what is overdue.

## Features
- Add, search and delete components
- Issue units to a student with a due date; return them
- Stock cannot be over-issued, even by simultaneous requests
- Overdue loans are highlighted
- Input validation and readable error messages

## Technologies
React 19, Vite, Node.js, Express 5, MongoDB, Mongoose, node:test, Supertest

## Architecture
React UI -> REST API (Express) -> Mongoose models -> MongoDB

    client/src   App.jsx (UI), api.js (requests)
    server/src   server.js (startup), app.js (middleware, errors), routes.js, models.js
    server/test  API tests

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/components?search= | List or search |
| POST | /api/components | Add |
| DELETE | /api/components/:id | Delete (blocked while issued) |
| GET | /api/loans | Open loans |
| POST | /api/loans | Issue |
| PATCH | /api/loans/:id/return | Return |

## Setup and run
Needs Node.js 20.19+ or 22.12+, and MongoDB (local or Atlas).

    cd server
    npm install
    cp .env.example .env     # set MONGO_URI
    npm start

In a second terminal:

    cd client
    npm install
    npm run dev              # http://localhost:5173

## Tests
With MongoDB running: `cd server && npm test`. This wipes the `labtrack_test` database (override with TEST_MONGO_URI).

## Screenshot
![LabTrack](docs/screenshot.png)

## Known limitations
- No login or roles; anyone with access can change data
- Component details cannot be edited after creation
- Stock and loan writes are not in one transaction, so a crash between them can leave counts wrong
- No pagination
- Dates are compared in UTC, so "today" shifts at 5:30 am IST
- The API allows all origins (CORS); restrict it before deployment

## AI development experience
The initial version was drafted with Claude. Code0 was then used for the tasks below.

<!-- Paste your completed entries from docs/CODE0_LOG.md here -->
