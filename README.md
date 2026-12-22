# DeployLog

A small MERN app for logging **deployments** and **incidents** in one place, so a team can see what shipped, what broke and what is still open.

Built for the Frigga Cloud Labs Software Developer Intern technical assessment.

## The problem it solves

Small DevOps teams often track releases and outages in chat messages or spreadsheets. That makes it hard to answer "what was deployed right before the site broke?", incidents get fixed but never recorded, and nobody has a quick view of how many serious issues are still open. DeployLog keeps releases and incidents together, with a live summary.

## User workflows

1. Register or log in.
2. Check the dashboard for open and critical incidents.
3. Report an incident and move it from Open to Investigating to Resolved.
4. Log each deployment and filter the history to see what shipped before a problem.

## Features

- **Register, log in and log out**; passwords are hashed with bcrypt, and data routes require a login token (valid for one day)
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
| Authentication | JSON Web Tokens, bcryptjs |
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
├── Frontend/                 React app (Vite)
│   └── src/
│       ├── api.js          the only place that calls fetch
│       ├── pages/          Dashboard, IncidentsPage, DeploymentsPage
│       └── components/     forms, badges, field wrapper
├── docs/                   screenshots
└── Backend/
    ├── src/
    │   ├── app.js          Express app (no port; imported by tests)
    │   ├── server.js       connects to MongoDB, then listens
    │   ├── models/         User, Incident, Deployment (schemas + validation)
    │   ├── controllers/    request logic
    │   ├── routes/         URL to controller mapping
    │   ├── middleware/     auth check, error handling, id validation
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
# clone this repository (use the green "Code" button for the URL), then:
cd deploylog
npm install                 # installs the root helper (concurrently)
npm run install:all         # installs server and client dependencies
```

### 3. Configure the environment

```bash
cp Backend/.env.example Backend/.env
```

Open `Backend/.env` and set `MONGODB_URI` to your Atlas string, replacing `<username>` and `<password>` and keeping `/deploylog` as the database name:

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

No concurrently? Use two terminals: `npm run dev --prefix Backend` and `npm run dev --prefix Frontend`.

Optional sample data (replaces existing data in the `deploylog` database):

```bash
npm run seed
```

### 5. Run the tests

```bash
npm test
```

- `unit.test.js` checks model validation and request checks that need no database.
- Test files include a test token, so no real account is needed.
- `api.test.js` runs full create, filter, update, delete and stats workflows against an in-memory MongoDB. The first run downloads a MongoDB binary, so it needs internet once. It never touches your Atlas data.


## Screenshots

![Login Page](./screenshots/login.png)

![Register Page](./screenshots/register.png)

![Dashboard](./screenshots/dashboard.png)

![Incident](./screenshots/incident.png)

![Deployment](./screenshots/deployment.png)
## AI development experience

**Code0 (CodeZero) VS Code extension:** I installed it and opened this project in its chat. My first task, writing register and login tests, did not run because the chat was set to GitHub Copilot CLI, which is not installed on my machine. I have not yet completed any development activity with Code0, so none is claimed here.

**Other AI assistance:** I used Claude to help build the login and registration feature, the tests for it and this documentation.

**Planned Code0 activities:** tracing the login flow, a security review of `Backend/src`, and adding authentication tests.

## Known limitations and next steps

- Anyone can register, and every account can view and edit all data. Next step: invites and roles.
- No password reset or login rate limiting.
- The login token is stored in `localStorage`, which a script injection flaw could expose.
- `npm audit` reports vulnerabilities in the server dependencies that have not been reviewed yet.
- Registration and login have no dedicated automated tests yet.
- Lists are capped at 200 items with no pagination, and there are no real-time updates.
- Deployments cannot be edited, and incident edits keep no history.
- The React UI has no automated tests.

## Repository
    
 ## Repository

**GitHub:** [https://github.com/ak-pravin-121/OpsLedger](https://github.com/ak-pravin-121/OpsLedger)

**Branch:** `main`