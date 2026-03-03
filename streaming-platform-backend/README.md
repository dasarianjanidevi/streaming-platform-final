# Streaming Platform Backend API

A complete backend API for a streaming platform (Disney+ Hotstar style) built with **Node.js**, **Express.js**, and **SQLite**. It supports user accounts, profiles, VOD/live content, sports, channels, subscriptions, watchlist, and device management.

## Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** SQLite (better-sqlite3)
- **Auth:** JWT
- **Validation:** express-validator
- **Security:** bcrypt (passwords), rate limiting, CORS

## Setup

### Prerequisites

- Node.js 18 or later
- npm or yarn

### Installation

1. **Clone and install dependencies**

   ```bash
   cd streaming-platform-backend
   npm install
   ```

2. **Environment**

   Copy `.env.example` to `.env` and adjust if needed:

   ```bash
   cp .env.example .env
   ```

   Defaults:

   - `PORT=3000`
   - `JWT_SECRET` – set a strong secret in production
   - `DB_PATH=./database/streaming.db`

3. **Initialize database and seed data**

   ```bash
   npm run init-db
   npm run seed
   ```

4. **Start the server**

   ```bash
   npm start
   ```

   For development with auto-reload:

   ```bash
   npm run dev
   ```

   API base URL: `http://localhost:3000`

### Test user (after seed)

- **Email:** `john@example.com`
- **Password:** `password123`

Use this user to call authenticated endpoints (e.g. profiles, stream, watchlist, devices).

---

## Database Design

### Overview

The schema supports:

- **Users** – account, subscription, preferred languages, country
- **Profiles** – up to 7 per user, adult/kids, avatar, language preferences
- **Content** – movies, series, documentaries with genres, cast, audio/subtitle languages
- **Seasons & Episodes** – for TV shows
- **Sports** – tournaments, events, scorecards
- **Channels** – live TV with EPG
- **Watch history** – resume position per content/episode or sports event
- **Watchlist** – saved content and sports events
- **Devices & active streams** – device limit and concurrent stream tracking
- **Subscriptions** – plans, payments

### Design decisions

1. **Content vs sports**  
   VOD (movies/series) is in `content`; live sports in `sports_events`. Watch history and watchlist support both via `content_id`/`episode_id` or `sports_event_id`.

2. **Multi-language**  
   `languages` table; `content_languages` links content to languages with type `audio` or `subtitle`. Regional availability uses `allowed_countries` on content and sports_events.

3. **Profiles**  
   Up to 7 profiles per user enforced in application code. Profile-specific watch history and watchlist use `profile_id`.

4. **Device limits**  
   `subscription_plans.max_devices`; `active_streams` tracks current streams; heartbeats mark active sessions. Stale streams are cleared after a timeout.

5. **Integrity**  
   Foreign keys, CHECK constraints, and unique/partial unique indexes (e.g. watchlist per profile per content or sports event) keep data consistent.

### Main tables

| Table                 | Purpose                          |
|-----------------------|----------------------------------|
| users                 | Account, subscription, country  |
| profiles              | Per-user profiles (max 7)        |
| subscription_plans    | Tiers and limits                 |
| content               | Movies, series, documentaries    |
| content_genres        | Content ↔ genres                 |
| content_languages     | Audio/subtitle languages         |
| content_cast          | Cast per content                 |
| seasons, episodes     | Series structure                 |
| sports_tournaments    | Tournaments                      |
| sports_events         | Matches, status, score           |
| sports_scorecard      | Live scorecard data              |
| channels, channel_epg | Live channels and program guide  |
| watch_history         | Progress and resume              |
| watchlist             | Saved content/sports             |
| devices               | Registered devices               |
| active_streams        | Current streams (device limit)   |
| payments              | Subscription payment history     |

---

## API Documentation

Base path: `/api`

### Authentication

| Method | Endpoint            | Description        | Auth   |
|--------|---------------------|--------------------|--------|
| POST   | /auth/register      | Register           | No     |
| POST   | /auth/login         | Login              | No     |
| POST   | /auth/verify-otp    | Verify OTP (phone) | No     |

**Register** – Body: `{ "name", "email", "password", "phone?", "country?" }`  
**Login** – Body: `{ "email", "password" }` → returns `token`, `user`, `profiles`  
Use header: `Authorization: Bearer <token>` for protected routes.

### Profiles

| Method | Endpoint             | Description       | Auth |
|--------|----------------------|-------------------|------|
| POST   | /profiles            | Create profile    | Yes  |
| GET    | /profiles            | List profiles     | Yes  |
| POST   | /profiles/:id/select | Select profile    | Yes  |
| PUT    | /profiles/:id/settings | Update settings | Yes  |

Create: `{ "name", "avatar?", "isKids?", "ageGroup?", "contentLanguages?" }`

### Content

| Method | Endpoint                        | Description      | Auth   |
|--------|----------------------------------|------------------|--------|
| GET    | /content/home                    | Home sections    | Optional |
| GET    | /content/movies                  | Movies (filters) | No     |
| GET    | /content/shows                   | TV shows         | No     |
| GET    | /content/sports                  | Sports events    | No     |
| GET    | /content/:id                     | Content detail   | No     |
| GET    | /content/:id/seasons             | Seasons of show  | No     |
| GET    | /content/season/:seasonId/episodes | Episodes       | No     |

Query params examples:  
- Movies: `genre`, `language`, `year`, `free`, `sort` (e.g. recent, imdb_rating)  
- Sports: `sport`, `tournament`, `live`

### Streaming

| Method | Endpoint           | Description     | Auth |
|--------|--------------------|-----------------|------|
| GET    | /stream/:contentId | Get stream URL  | Yes  |
| POST   | /stream/heartbeat  | Update progress | Yes  |

Stream query: `quality`, `language`, `episode` (for series).  
Heartbeat body: `{ "contentId", "episodeId?", "currentTime", "duration", "quality?", "device?" }`  
Send `X-Device-Id` and optionally `X-Profile-Id` for resume/watch history.

### Sports

| Method | Endpoint                  | Description   |
|--------|---------------------------|---------------|
| GET    | /sports/live              | Live events   |
| GET    | /sports/:matchId/scorecard| Match scorecard |

### Watchlist

| Method | Endpoint              | Description   | Auth |
|--------|------------------------|---------------|------|
| POST   | /watchlist/add         | Add item      | Yes  |
| GET    | /watchlist             | Get watchlist | Yes  |
| DELETE | /watchlist/:contentId  | Remove        | Yes  |

Add body: `{ "contentId", "contentType" }` (contentType: movie, series, sports, documentary). For sports, `contentId` is the sports event id.

### Search

| Method | Endpoint           | Description     |
|--------|--------------------|-----------------|
| GET    | /search            | Search (q, type, language) |
| GET    | /search/trending   | Trending searches |

### Channels

| Method | Endpoint          | Description   |
|--------|-------------------|---------------|
| GET    | /channels         | List channels |
| GET    | /channels/:id/epg | EPG (query: date) |

### Subscription

| Method | Endpoint           | Description   | Auth |
|--------|--------------------|---------------|------|
| GET    | /subscription/plans| List plans    | No   |
| POST   | /subscription/upgrade | Upgrade    | Yes  |
| GET    | /subscription/me   | Current subscription | Yes |
| POST   | /subscription/cancel | Cancel subscription (back to Free) | Yes |
| GET    | /subscription/payments | Payment history | Yes |

Upgrade body: `{ "planId" }`

### Devices

| Method | Endpoint            | Description      | Auth |
|--------|---------------------|------------------|------|
| GET    | /devices            | List devices     | Yes  |
| GET    | /devices/limit      | Device limit     | Yes  |
| DELETE | /devices/:deviceId  | Remove device    | Yes  |

### Download (bonus)

| Method | Endpoint           | Description     | Auth |
|--------|--------------------|-----------------|------|
| POST   | /download/request  | Request download| Yes  |
| GET    | /download          | List downloads  | Yes  |

Request body: `{ "contentId", "quality?", "language?" }`

### Error responses

- **400** – Bad Request (validation/invalid input)
- **401** – Unauthorized (missing/invalid token)
- **403** – Forbidden (subscription required/expired)
- **404** – Not Found
- **409** – Conflict (e.g. device limit, duplicate watchlist)
- **410** – Gone (content unavailable)
- **429** – Too Many Requests (rate limit)
- **451** – Unavailable For Legal Reasons (geo-restriction)
- **500** – Internal Server Error

---

## Assumptions

1. **Stream URLs** – Placeholder URLs (e.g. `https://stream.example.com/...`). Real CDN/DRM integration would replace these.
2. **OTP** – `verify-otp` assumes OTP was stored hashed in `otp_verification` by an external process (e.g. SMS gateway); no “send OTP” endpoint is implemented.
3. **Geo-restriction** – Implemented in middleware; country from `req.user.country` or `X-Country` header.
4. **Device registration** – Devices can be recorded when used (e.g. heartbeat); dedicated “register device” flow is minimal.
5. **Profile limit** – Maximum 7 profiles per user enforced in application code, not in DB constraint.
6. **Subscription expiry** – Stored as date; no cron for auto-expiry (checked on each request).

---

## Project structure

```
streaming-platform-backend/
├── src/
│   ├── config/database.js
│   ├── controllers/   (auth, profile, content, stream, sports, watchlist, search, channel, subscription, device, download)
│   ├── middleware/   (auth, subscription, deviceLimit, geoRestriction, validate, errorHandler)
│   ├── routes/       (one file per domain)
│   ├── utils/        (constants, helpers, drm)
│   └── app.js
├── database/
│   ├── schema.sql
│   ├── seeds.sql
│   ├── init.js
│   └── seed.js
├── .env.example
├── package.json
├── README.md
└── postman/
│   └── Streaming-Platform-API.postman_collection.json
```

---

## Postman

Import `postman/Streaming-Platform-API.postman_collection.json` into Postman. It includes sample requests for all documented endpoints. Set the collection variable `baseUrl` to `http://localhost:3000` and `token` after login.
