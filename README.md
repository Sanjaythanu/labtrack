# LabTrack

A MERN app for issuing and returning electronics lab components. It replaces the paper register: staff can see what is free and who holds what.

## Features
- Add, search, delete components and edit total stock
- Issue units to a student with a due date, and return them
- Stock cannot be over-issued, even by simultaneous requests
- Overdue loans are highlighted
- Input validation and readable error messages

## Technologies
React, Vite, Node.js, Express 5, MongoDB, Mongoose, node:test, Supertest

## Architecture
React UI -> REST API (Express) -> Mongoose models -> MongoDB

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/components?search= | List or search |
| POST | /api/components | Add |
| PATCH | /api/components/:id | Change total stock |
| DELETE | /api/components/:id | Delete (blocked while issued) |
| GET | /api/loans | Open loans |
| POST | /api/loans | Issue |
| PATCH | /api/loans/:id/return | Return |

## Setup and run
Needs Node.js 20.19+ or 22.12+, and MongoDB 4.2+ (local or Atlas).

    cd server
    npm install
    cp .env.example .env     # Windows: copy .env.example .env
    npm start

In a second terminal:

    cd client
    npm install
    npm run dev              # http://localhost:5173

## Tests
With MongoDB running: `cd server && npm test`. This wipes the `labtrack_test` database.

## Screenshot
![LabTrack](docs/screenshot.png)

## Known limitations
- No login or roles
- Component name and category cannot be edited
- Issue and return update two documents without a transaction, so a failure between the writes can leave stock counts wrong
- No pagination
- Dates are compared in UTC
- CORS allows all origins

## AI development experience
Claude drafted the initial version. I then used Code0 for these tasks:
1. Tracing how a loan request flows through the app
2. Adding stock editing
3. Adding tests and confirming they catch a broken rule
4. Reviewing the routes and fixing a delete/issue race

Details of what I verified are in [docs/CODE0_LOG.md](docs/CODE0_LOG.md).