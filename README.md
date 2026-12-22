# DeployLog

A small MERN app for logging **deployments** and **incidents** in one place, so a team can see what shipped, what broke and what is still open.

Built for the Frigga Cloud Labs Software Developer Intern technical assessment.

## The problem it solves

Small DevOps teams often track releases and outages in chat messages or spreadsheets. That makes it hard to answer "what was deployed right before the site broke?", incidents get fixed but never recorded, and nobody has a quick view of how many serious issues are still open. DeployLog keeps releases and incidents together, with a live summary.

## Features

- Create, view, edit and delete **incidents** (title, service, severity, status, description, reporter)
- Change an incident's status from the list; `resolvedAt` is set and cleared automatically
- Log and delete **deployments** (service, version, environment, result, notes, deployer)
- Search and filter incidents by text, severity and status; deployments by service, environment and result
- **Dashboard**: open incidents, critical unresolved, deployments and failures in the last 7 days, open incidents by severity, latest open incidents
- Validation on the client (instant feedback) and the server (the source of truth), with clear field-level messages
- Loading, empty and error states in the UI

## Tech stack

| Layer | Choice |
|---|---|
| Database | MongoDB Atlas, accessed with Mongoose |
| Backend | Node.js, Express 4 |
| Frontend | React 18, Vite |
| Tests | Jest, Supertest, mongodb-memory-server |

## Architecture

```
Browser (React)  --/api/*-->  Express routes  -->  Controllers  -->  Mongoose models  -->  MongoDB Atlas
                                   |                    |
                           validateObjectId        asyncHandler + AppError
                                   |
                       notFound + errorHandler (one consistent JSON error shape)
```

```
deploylog/
├── client/                 React app (Vite)
│   └── src/
│       ├── api.js          the only place that calls fetch
│       ├── pages/          Dashboard, IncidentsPage, DeploymentsPage
│       └── components/     forms, badges, field wrapper
└── server/
    ├── src/
    │   ├── app.js          Express app (no port; imported by tests)
    │   ├── server.js       connects to MongoDB, then listens
    │   ├── models/         Incident, Deployment (schemas + validation)
    │   ├── controllers/    request logic
    │   ├── routes/         URL to controller mapping
    │   ├── middleware/     error handling, id validation
    │   └── seed.js         optional sample data
    └── tests/              unit.test.js (no DB), api.test.js (in-memory DB)
```

Design decisions worth knowing:

- **`app.js` is separate from `server.js`** so tests can use the app without opening a port or needing a real database.
- **Update uses load, `set`, `save()`** rather than `findByIdAndUpdate`, so schema validation and the `resolvedAt` hook always run.
- **Request bodies are whitelisted** (`utils/pick.js`), so clients cannot set `_id`, `createdAt` or `resolvedAt`.
- **Filters accept only known values**, which blocks NoSQL operator injection such as `?status[$ne]=Open`; search text is regex-escaped.
- **All errors share one JSON shape**: `{ "message": "...", "errors": { "field": "..." } }`.

## API

Base URL: `http://localhost:5000/api`

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/auth/register` | Create an account (`name`, `email`, `password`) |
| POST | `/auth/login` | Log in, returns a token |
| GET | `/auth/me` | Current user |
| GET | `/incidents?q=&severity=&status=` | List incidents (newest first, max 200) |
| POST | `/incidents` | Create an incident |
| GET | `/incidents/:id` | Get one incident |
| PUT | `/incidents/:id` | Update an incident |
| DELETE | `/incidents/:id` | Delete an incident (204) |
| GET | `/deployments?q=&environment=&result=` | List deployments |
| POST | `/deployments` | Log a deployment |
| DELETE | `/deployments/:id` | Delete a deployment (204) |
| GET | `/stats` | Dashboard numbers |

All incident, deployment and stats routes need an `Authorization: Bearer <token>` header (otherwise `401`).

Status codes: `200`/`201`/`204` success, `400` validation or bad input, `404` not found, `500` unexpected error.

Example:

```bash
curl -X POST http://localhost:5000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{"title":"Checkout failing","service":"payments-api","severity":"High","reportedBy":"Asha"}'
```

## Setup (step by step)

**Requirements:** Node.js 18 or newer, Git, and a free MongoDB Atlas account.

### 1. Create the Atlas database

1. Sign in at <https://cloud.mongodb.com> and create a free **M0** cluster.
2. **Database Access** → *Add New Database User* → choose a username and password (keep them; avoid special characters in the password or URL-encode them).
3. **Network Access** → *Add IP Address* → *Add Current IP Address*. For quick testing you can allow `0.0.0.0/0`, but remove it afterwards.
4. **Database** → *Connect* → *Drivers* → copy the connection string.

### 2. Get the code and install

```bash
git clone <your-repo-url>
cd deploylog
npm install                 # installs the root helper (concurrently)
npm run install:all         # installs server and client dependencies
```

### 3. Configure the environment

```bash
cp server/.env.example server/.env
```

Open `server/.env` and set `MONGODB_URI` to your Atlas string, replacing `<username>` and `<password>` and keeping `/deploylog` as the database name:

```
MONGODB_URI=mongodb+srv://myuser:mypassword@cluster0.abcde.mongodb.net/deploylog?retryWrites=true&w=majority
```

Also set `JWT_SECRET` to a long random string:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`.env` is git-ignored. Never commit it.

### 4. Run

```bash
npm run dev
```

- API: <http://localhost:5000/api/health>
- App: <http://localhost:5173>

No concurrently? Use two terminals: `npm run dev --prefix server` and `npm run dev --prefix client`.

Optional sample data (replaces existing data in the `deploylog` database):

```bash
npm run seed
```

### 5. Run the tests

```bash
npm test
```

- `unit.test.js` checks model validation and request checks that need no database.
- `api.test.js` runs full create, filter, update, delete and stats workflows against an in-memory MongoDB. The first run downloads a MongoDB binary, so it needs internet once. It never touches your Atlas data.

## Screenshots

Add your own after running `npm run seed`, then save them in `docs/`:

- `docs/dashboard.png`
- `docs/incidents.png`
- `docs/deployments.png`

## AI-assisted development with Code0

> **Fill this section yourself with what you actually did.** List 3 to 5 real examples from your own use of the Code0 VS Code extension. Reviewers want specific, honest accounts, including what Code0 got wrong.

Copy this block once per example:

### Example 1: <short title>

- **Task:** what you were trying to do (for example, "write the Mongoose schema for incidents")
- **Prompt given to Code0:** the actual prompt you used
- **What Code0 produced:** a short description of the output
- **What I checked or changed:** how you verified it, and what you edited or rejected, and why
- **Outcome:** what you learned, or how it helped or slowed you down

## Known limitations and next steps

- Anyone can register, and every account can edit all data. Next step: invites and per-team access.
- No password reset or login rate limiting.
- Lists are capped at 200 items with no pagination.
- No real-time updates; the page refreshes data after your own actions.
- Incident edits do not keep a history of who changed what.
- Deployments cannot be edited, only created and deleted.
- Tests cover the API; the React UI has no automated tests yet.

## Publishing to GitHub

```bash
git init
git add .
git commit -m "DeployLog: MERN deployment and incident tracker"
git branch -M main
git remote add origin https://github.com/<your-username>/deploylog.git
git push -u origin main
```

Before pushing, run `git status` and confirm `server/.env` is **not** listed.
