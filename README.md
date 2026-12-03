# CyberStudy — IT 6203 Milestone 3 (Group 5)

CyberStudy is a web application that helps cybersecurity students organize study topics, track hands-on lab exercises, and keep a collection of learning resources.

It is built on the MEAN stack (MongoDB, Express.js, Angular, Node.js). Milestone 3 adds a third-party integration with **YouTube Data API v3**, so users can search for educational videos and save them as Learning Resources.

## 1. Features

The application has three integrated components, reached from the navigation bar:

| Component | Route | What it does |
|---|---|---|
| Study Topics | `/topics` | Create, view, update and delete study topics with category, difficulty, status, description and notes |
| Lab Tracker | `/labs` | Create, view, update and delete lab entries with related topic, tools used, lab date, completion status and notes |
| Learning Resources | `/resources` | Create, view, update and delete resources (article, video, documentation, tutorial, course, website) with links and notes; includes YouTube search |

**YouTube Data API v3 integration** (on the Learning Resources page):

- Search YouTube for videos (1–120 characters).
- Each result shows the thumbnail, title, channel, description and a link to open the video on YouTube.
- **Save to Learning Resources** stores the video in MongoDB as a `Video` resource, with the video URL as the link and the channel recorded in the notes.

**Validation and error handling:**

- Required fields are checked in the Angular forms and again by the Express API.
- The API ignores unknown fields, rejects non-text values and non-`http(s)` resource links, and returns clear error messages.
- If MongoDB is unavailable, the API returns HTTP 503 and the interface shows a connection error instead of failing silently.
- If the YouTube API key is missing or a search fails, the search panel shows a user-friendly message.
- Records are deleted only after a confirmation step.

## 2. Architecture

| Layer | Technology | Location |
|---|---|---|
| Frontend | Angular 22 (standalone components, reactive forms, router), TypeScript, HTML, CSS | `src/` |
| Backend | Node.js, Express.js | `server/index.js` |
| Database | MongoDB Atlas via Mongoose | configured by `MONGODB_URI` |
| Third-party API | YouTube Data API v3 (`search` endpoint) | called only from the Express server |

```
Browser (Angular, http://localhost:4200)
   │  /api/* requests
   ▼
Angular dev-server proxy (proxy.conf.json)
   ▼
Express API (http://localhost:8000)
   ├── /api/topics, /api/labs, /api/resources ──► MongoDB Atlas
   └── /api/youtube/search ─────────────────────► YouTube Data API v3
```

The YouTube API key is read from the server's private `.env` file and is never sent to the browser.

### API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Reports whether the database is connected |
| GET | `/api/{topics,labs,resources}` | List records (newest first) |
| POST | `/api/{topics,labs,resources}` | Create a record |
| PUT | `/api/{topics,labs,resources}/:id` | Update a record |
| DELETE | `/api/{topics,labs,resources}/:id` | Delete a record |
| GET | `/api/youtube/search?q=term` | Search YouTube (returns up to 5 videos) |

## 3. Repository

- **GitHub:** https://github.com/itschawk-labs/cyberstudy
- **Final Milestone 3 source branch:** `milestone-3` — https://github.com/itschawk-labs/cyberstudy/tree/milestone-3

## 4. Requirements

- Node.js 22 or newer (the server uses built-in `fetch` and `AbortSignal.timeout`) and npm
- A MongoDB Atlas cluster with a database user and your IP address on the Atlas network access list (a local MongoDB instance also works)
- A Google Cloud API key with **YouTube Data API v3** enabled

## 5. Configuration

### MongoDB Atlas

1. In Atlas, create (or reuse) a cluster and a database user.
2. Under **Network Access**, add your current IP address.
3. Copy the cluster's connection string and add the database name `cyberstudy` to it, e.g. `mongodb+srv://<user>:<password>@<cluster-host>/cyberstudy`.

### YouTube Data API v3 key

1. In the Google Cloud Console, create or select a project.
2. Enable **YouTube Data API v3** for that project.
3. Create an API key under **APIs & Services → Credentials**, and restrict it to YouTube Data API v3.

Each search uses YouTube API quota (100 units per search against the default daily quota).

### Environment variables

From the `server/` folder, copy `.env.example` to `.env` and fill in your own values. The `.env` file is private and is excluded by `.gitignore`.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string, including the `/cyberstudy` database name |
| `YOUTUBE_API_KEY` | Yes, for video search | Private YouTube Data API v3 key; without it, search returns a "not configured" message |
| `PORT` | No | Express server port (default `8000`) |
| `CLIENT_ORIGIN` | No | Origin allowed by CORS (default `http://localhost:4200`) |
| `DNS_SERVERS` | No | Only for the Windows/VPN DNS workaround below |

## 6. Running locally

Use two terminals.

**Terminal 1 — Express API (from `server/`):**

```bash
cd server
npm install
cp .env.example .env    # then edit .env with your own values
npm start
```

The console should print `CyberStudy API listening on localhost:8000` and `MongoDB connected`. Open http://localhost:8000/api/health — it should report `"database": "connected"`.

**Terminal 2 — Angular frontend (from the repository root):**

```bash
npm install
npm start
```

`npm start` runs `ng serve --proxy-config proxy.conf.json`. The proxy forwards every `/api` request from the Angular dev server to Express on port 8000, so the frontend needs no hard-coded server URL.

Open http://localhost:4200 and use the navigation bar to visit **Study Topics**, **Lab Tracker** and **Learning Resources**.

To build the frontend for production: `npm run build`.

### Windows/VPN DNS workaround

Only if Node.js reports `querySrv ECONNREFUSED` for an Atlas `mongodb+srv://` URI while an SRV lookup to 8.8.8.8 succeeds, set `DNS_SERVERS=8.8.8.8` in your private `server/.env`. This affects only the Node process and does not change system DNS.

## 7. Testing status

**Manual functional and integration testing (December 2–3, 2026)** was performed on the merged `milestone-3` code, running locally against MongoDB Atlas and the live YouTube Data API, and recorded on video by both team members:

- Create, Read, Update and Delete in Study Topics, Lab Tracker and Learning Resources, with each create, update and delete verified in the MongoDB Atlas Data Explorer.
- Persistence after a full browser refresh.
- Required-field validation in all three components.
- YouTube search, empty-search validation, saving a result to Learning Resources, and error messages for a failed save and an unavailable database.
- Navigation between components, and Angular–Express communication verified in the browser Network tab.

All tests passed. Test tables and screenshots are in the Milestone 3 lab report.

**Automated checks on the integration branch:** `npm ci`, `npm run build` (Angular production build), `node --check server/index.js` and `git diff --check` all passed. Automated Vitest unit tests were not implemented (optional for Milestone 3).


## 8. Security

- Never commit `server/.env`, an Atlas connection string with credentials, an API key, or `node_modules`. `.gitignore` excludes all `.env` files except `.env.example`.
- `server/.env.example` contains placeholders only.
- The YouTube API key stays on the server; the browser only calls `/api/youtube/search`.
- Use your own Atlas database user and API key, and restrict the API key to YouTube Data API v3.

## 9. Team

- **Chad Hawkins** — Backend (Express/MongoDB), YouTube Data API v3 integration, API testing, GitHub integration.
- **Marcianna Newell** — Angular frontend, including the YouTube search and save interface, navigation and form behavior, UX consistency, and application screenshots.
- The original proposal also assigned Learning Resources to Jamil Beauge.
