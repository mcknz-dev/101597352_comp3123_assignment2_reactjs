# COMP3123 Assignment 2 — Full Stack Employee Management

Student: Mackenzie Hodgson (101597352)
Course: COMP3123 Full Stack Development — I, Assignment 2 (12%)

## Purpose

A full stack MERN application for managing employees. Users sign up and log
in, then create, view, update, delete and search only their own employees.
Each employee can have a profile picture. The application is built on the
secured backend from Assignment 1, updated with a search API, profile
picture upload and CORS, plus a React frontend and Docker Compose deployment.

## Technologies

- Backend: Node.js, Express 5, MongoDB / Mongoose, JSON Web Tokens,
  bcryptjs, Helmet, express-rate-limit, express-validator, Multer, CORS,
  Morgan logging
- Frontend: React 18, Vite, react-router-dom 6, Axios, custom CSS
- Database: MongoDB 8 (database name `comp3123_assignment2`)
- Deployment: Docker Compose — mongo, mongo-express, backend, frontend

## Architecture

```
Browser (React frontend, port 3000)
    |  HTTP + Axios, Authorization: Bearer <JWT>
    v
Backend (Express, port 5000)
    |  Mongoose
    v
MongoDB (comp3123_assignment2)
```

The frontend never connects to MongoDB directly. Every employee request
goes through the backend, which checks the JWT, identifies the user from
the token, and only returns or changes employees owned by that user.
Uploaded pictures are stored on disk in the backend `uploads/` folder
(persisted by a Docker volume) and served at `/uploads/<filename>`.

## Project structure

```
101597352_comp3123_assignment2_reactjs/
├── docker-compose.yml
├── README.md
├── .gitignore
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── server.js
│   ├── config/db.js
│   ├── controllers/        # userController, employeeController
│   ├── routes/             # userRoutes, employeeRoutes
│   ├── models/             # User, Employee
│   ├── middleware/         # auth, rateLimiter, validate, upload
│   ├── utils/logger.js
│   ├── uploads/            # profile pictures (not committed)
│   └── logs/               # access.log (not committed)
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── .env.example
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api/api.js          # Axios instance + interceptors
│       ├── context/AuthContext.jsx
│       ├── components/         # Navbar, ProtectedRoute
│       └── pages/              # Login, Signup, EmployeeList,
│                               # EmployeeForm, EmployeeDetails, NotFound
└── postman/
    └── COMP3123_Assignment2.postman_collection.json
```

## Installation and running

### Option A — Docker Compose (recommended)

Requirements: Docker and Docker Compose.

```bash
docker compose up --build
```

Then open:

- Frontend: http://localhost:3000
- Backend health check: http://localhost:5000/health
- Mongo Express (MongoDB viewer): http://localhost:8081

Stop with `docker compose down`. Add `-v` to also remove the data volumes.

### Option B — Run locally without Docker

Requirements: Node.js 20+, a local MongoDB on port 27017 (or MongoDB Atlas).

Backend:

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGODB_URI, JWT_SECRET and CORS_ORIGIN
npm start
```

The backend runs at http://localhost:5000.

Frontend:

```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL should point at the backend, e.g. http://localhost:5000
npm run dev
```

The frontend runs at http://localhost:5173.

### Run the API tests

Import `postman/COMP3123_Assignment2.postman_collection.json` into
Postman, set the `baseUrl` variable to `http://localhost:5000`, run the
requests in order: signup, login (the collection saves the token), then
the employee requests.

## Configuration

### Backend (`backend/.env`)

| Variable | Example | Description |
| --- | --- | --- |
| `PORT` | `5000` | Port the backend listens on |
| `MONGODB_URI` | `mongodb://mongo:27017/comp3123_assignment2` | MongoDB connection string. In Docker Compose use the service name `mongo`, not `localhost`. The database name must be `comp3123_assignment2`. |
| `JWT_SECRET` | `replace_with_a_long_random_secret` | Secret used to sign JWTs. Never commit a real secret. |
| `CORS_ORIGIN` | `http://localhost:3000` | The only origin allowed to call the API from a browser. A comma-separated list is also accepted. No wildcard is used. |

### Frontend (`frontend/.env`)

| Variable | Example | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000` | Base URL of the backend API. This value is visible in the browser, so it must never contain a secret. |

Never commit a real `.env` file. Use the `.env.example` files as templates.

## API

Base URL: `http://localhost:5000` (or the deployed backend URL).

### User

| Method | Endpoint | Status | Description |
| --- | --- | --- | --- |
| POST | `/api/v1/user/signup` | 201 | Register a user. Body: `username` (min 3 chars), `email`, `password` (min 8 chars). Duplicate username or email returns 409. |
| POST | `/api/v1/user/login` | 200 | Log in with `username` + `password` or `email` + `password`. Returns a JWT (`token`) and the user. Wrong credentials return 401. |

### Employee

All employee endpoints require `Authorization: Bearer <jwt>`.

| Method | Endpoint | Status | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/emp/employees` | 200 | List the authenticated user's employees |
| POST | `/api/v1/emp/employees` | 201 | Create an employee. JSON or `multipart/form-data` with an optional `profile_picture` file |
| GET | `/api/v1/emp/employees/search?department=&position=` | 200 | Search the authenticated user's employees by department and/or position. Case-insensitive, partial matches. Returns `[]` when nothing matches. |
| GET | `/api/v1/emp/employees/{eid}` | 200 | Get one employee owned by the authenticated user |
| PUT | `/api/v1/emp/employees/{eid}` | 200 | Update an employee. JSON or `multipart/form-data` with an optional replacement `profile_picture` |
| DELETE | `/api/v1/emp/employees?eid=xxx` | 204 | Delete an employee owned by the authenticated user |

Employee fields: `first_name`, `last_name`, `email`, `position`,
`salary`, `date_of_joining`, `department`, `profile_picture`
(path or URL of the stored image, e.g. `/uploads/<filename>`).

### Profile picture upload

- Send the picture as `multipart/form-data` with the field name
  `profile_picture`, together with the normal employee fields.
- Only JPEG, PNG and WebP images are accepted; anything else is
  rejected with 400.
- Maximum file size is 2 MB; larger files are rejected with 400.
- Files are saved with a generated unique name (the original file name
  is never trusted) and served from `/uploads`.
- When an employee is deleted, or their picture is replaced, the old
  file is removed where practical.
- Image bytes are not stored in MongoDB; only the path is stored.

### Health check

`GET /health` returns `{"status":"OK"}` with status 200. Docker Compose
uses it as the backend health check.

## Authentication and authorization

- Signup stores the password hashed with bcryptjs (the plain password
  is never stored). Login checks the password against the hash and, on
  success, returns a JWT signed with `JWT_SECRET` that expires after
  1 hour.
- The frontend stores the JWT in `localStorage` (with the logged-in
  user in the Auth Context) so the session survives a page refresh.
  The Axios instance attaches it to protected requests as
  `Authorization: Bearer <jwt>`.
- The backend `auth` middleware verifies the token on every employee
  route. A missing, invalid or expired token returns 401, and the
  frontend clears the session and redirects to `/login`.
- Ownership is enforced on the server, never by trusting the client:
  every employee query includes `user: <id from the token>`, so a user
  can only list, view, update, delete or search their own employees.
  Requesting another user's employee returns 404.

## Security

- Password hashing with bcryptjs; passwords are never returned by the API
  and never written to logs.
- JWT authentication with `Authorization: Bearer <jwt>`, 1-hour expiry.
- Helmet security headers, with the cross-origin resource policy set so
  images served from `/uploads` load in the browser.
- Rate limiting on signup and login: 10 attempts per 15 minutes per IP;
  further attempts return 429, which the frontend shows as a friendly
  "too many requests" message.
- Input validation on all user-controlled data with express-validator
  (400 on validation failure). Search text is escaped before it is used
  in a regular expression.
- CORS allows only the configured frontend origin (`CORS_ORIGIN`); no
  wildcard is used. The `Authorization` header is allowed.
- File upload restrictions: image types only, 2 MB limit, generated
  unique file names, no path traversal or executable uploads.
- Secrets are read from environment variables; `.env` is never
  committed and `.env.example` files contain placeholders only.

## Frontend

Routes (react-router-dom):

| Route | Screen | Access |
| --- | --- | --- |
| `/login` | Login | Public |
| `/signup` | Signup | Public |
| `/employees` | Employee list, with search | Authenticated |
| `/employees/add` | Add employee | Authenticated |
| `/employees/:id` | View employee details | Authenticated |
| `/employees/:id/edit` | Update employee | Authenticated |
| any other URL | Not Found page | Public |

Protected routes redirect unauthenticated users to `/login`. Logged-in
users visiting `/login` or `/signup` are redirected to `/employees`.
Logout clears the token and user state and redirects to `/login`;
protected pages then redirect again if reached with the back button.

Main components and state:

- `src/api/api.js` — shared Axios instance with `baseURL` from
  `VITE_API_URL`, a request interceptor that adds the Bearer token, and
  a response interceptor that clears the session on 401.
- `src/context/AuthContext.jsx` — login, signup and logout, and the
  current user / token state, persisted in `localStorage`.
- `src/components/ProtectedRoute.jsx` — route guard.
- `src/components/Navbar.jsx` — navigation bar, which changes depending
  on whether the user is logged in.
- `src/pages/EmployeeList.jsx` — employee table with thumbnail, name,
  position, department, salary, joining date and actions; search
  controls for department and position that call the backend search API
  (debounced, with a clear-search action); loading, empty and error states.
- `src/pages/EmployeeForm.jsx` — add / update form with controlled
  inputs, client-side validation, picture preview before submit, and
  `FormData` (`multipart/form-data`) when a picture is included.
- `src/pages/EmployeeDetails.jsx` — full employee details including the
  profile picture, with update and delete actions.

Error handling in the UI covers invalid credentials (401), user already
exists (409), validation errors (400), not found / not yours (404),
too many requests (429), invalid file type or file too large, and
network failure / server unavailable. Failed requests never crash the
app and never show raw stack traces.

## Logging and health check

- HTTP requests are logged with Morgan to `backend/logs/access.log`
  (locally) or the `backend-logs` Docker volume. Passwords, JWT secrets
  and full tokens are never logged.
- Health check: `GET /health` returns `{"status":"OK"}`.

## Sample test credentials

Test accounts created during testing (local test database only):

| User | Username | Email | Password |
| --- | --- | --- | --- |
| User A | `testuser_a` | `usera@test.local` | `TestPass123` |
| User B | `testuser_b` | `userb@test.local` | `TestPass123` |

User A owns Alice Anderson (Senior Developer, Engineering, with a
profile picture). User B owns Carol Chen (Developer, Engineering).
Each user can only see their own employees.

## Known limitations

- Docker Compose was authored and validated by inspection on this
  machine, but Docker itself was not installed on the machine used to
  build this submission, so `docker compose up --build` could not be
  run end to end here. The backend and frontend were tested locally
  against a local MongoDB 8 instance (see Testing below). Run
  `docker compose up --build` on a machine with Docker before
  demonstrating the deployment.
- Profile pictures are stored on the backend disk (persisted by the
  `uploads-data` Docker volume). They are not replicated to cloud
  storage, so a fresh volume starts with no pictures.
- JWTs are stored in `localStorage`, which is the approach specified
  for this assignment; a token remains valid until its 1-hour expiry
  even after logout on another tab.
- The frontend is served by nginx in Docker; the backend URL is baked
  in at build time from `VITE_API_URL` (default
  `http://localhost:5000` in `docker-compose.yml`).

## Testing

Backend API tested with curl against a local MongoDB 8 instance
(`mongodb://127.0.0.1:27017/comp3123_assignment2`), all passing:

- Signup 201, duplicate signup 409, short password 400
- Login by username and by email 200, wrong password 401
- Create employee with picture 201, without picture 201
- List: User A sees only their 2 employees, User B sees only their 1
- Search by department (case-insensitive), by position, by both, and
  no match returning `[]` with 200; search never returns the other
  user's employees
- Get own employee 200, get other user's employee 404; update own
  employee with a new picture 200, update other user's 404
- Upload wrong file type 400, upload over 2 MB 400, uploaded picture
  served from `/uploads` with 200 and `image/png`
- Delete other user's employee 404, delete own employee 204
- No token 401, invalid token 401
- CORS preflight from `http://localhost:3000` allowed; request from
  an unlisted origin rejected with 403
- Rate limiting: after 10 login attempts in 15 minutes, further
  attempts return 429
- Health check `GET /health` returns 200 `{"status":"OK"}`

The React UI was tested in a headless browser against the same
backend: signup, login, employee list, add with picture preview,
view, update, delete with confirmation, search, protected-route
redirect when logged out, logout redirect, and the two-user isolation
check (User A cannot open User B's employee by typing its URL).
