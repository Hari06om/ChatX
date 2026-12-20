# ChatX

ChatX is a MERN real-time messaging app. It covers one-to-one and group chat, audio calls, and video conferencing with screen sharing.
**MongoDB** stores accounts, preferences and call history. **[Stream Chat](https://getstream.io/chat/)** carries messages and attachments. **[Stream Video](https://getstream.io/video/)** carries calls.
ChatX doesn't keep its own copy of messages; they live in Stream.

## Features

- **Accounts:** register, log in and log out. Passwords are hashed with bcrypt, and sessions use a JWT in an HTTP-only cookie. There is a profile page (name, bio, picture, password change), and preferences (theme, sound, notifications) are saved to the account.
- **Chat:** one-to-one and group conversations with real-time delivery, typing indicators, online/last-seen status, read receipts, unread counts, image and file sharing, timestamps, and message history with infinite scroll.
- **Groups:** create a group with a name and picture. The admin can rename it, change its picture, and add or remove members. Any member can leave; if the admin leaves, admin rights pass to the next member.
- **Calls:** one-to-one and group calls, audio-only or video. Calls ring with Accept/Decline. During a call you can mute, turn the camera off, share your screen, open the participants panel, and switch between speaker and grid layouts.
- **Call history** in MongoDB: completed calls with duration, plus missed and rejected calls, with filters and one-click call-back.
- **UI:** light and dark themes; responsive on desktop, tablet and mobile.

## How it fits together

- The browser gets a 24-hour Stream user token from `/api/stream/chat-token` and `/api/stream/video-token`. **The browser never sees `STREAM_API_SECRET`.**
- The server creates and manages all channels with `@stream-io/node-sdk`. This is how it enforces membership and the group-admin rules.
- Every ChatX user is mirrored into Stream when they register, log in or update their profile.

## Setup

1. **Stream:** create an app at https://dashboard.getstream.io and copy its API key and secret into `backend/.env`.
2. **MongoDB:** use a local instance or Atlas. For Atlas, replace `<db_password>` in the connection string and allow your IP.
3. **Environment:** copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`. On macOS, port 5000 is used by AirPlay Receiver, so use 5001 in both files.
4. **Install and run:**
   ```bash
   npm run install:all
   npm run dev        # API + web together via concurrently
   ```
   Then open http://localhost:5173 and use two browsers with two accounts.

## REST API (`/api`)

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` `/auth/login` `/auth/logout` · GET `/auth/me` | Auth (rate-limited) |
| GET | `/users?search=&page=&limit=` · `/users/:id` | Paginated search, profile |
| PUT | `/users/profile` · `/users/preferences` | Update profile / preferences |
| GET | `/stream/chat-token` · `/stream/video-token` | Stream user tokens |
| POST | `/conversations/direct` | `{userId}` → distinct 1-to-1 channel |
| POST | `/conversations/group` | Create a group (multipart: name, memberIds JSON, image) |
| PATCH | `/conversations/group/:id` | Rename / change picture (admin only) |
| POST/DELETE | `/conversations/group/:id/members[/:userId]` | Add / remove members (admin only) |
| POST | `/conversations/group/:id/leave` | Leave the group |
| GET/POST/PATCH | `/calls` · `/calls/:streamCallId` | Call history (members only) |

## Testing

All tests were run with real Stream keys:

- **API tests (23 checks):** auth, tokens, search, channels, group permissions, privacy and call history.
- **Browser tests (20 checks):** two or three users in headless Chromium. Covered messaging, typing, uploads, groups, a ringing video call connecting with video on both sides, screen-share and participant controls, a rejected call, and call history.

## Email (Vernata Labs Mail API)

ChatX sends four transactional emails through the mail API set in `VERNATA_LABS_MAIL_API_URL`:

- **Welcome + verify email:** sent at registration, with a link that expires after 24 hours. A banner in the app offers **Resend link** until the address is verified.
- **Password reset:** request it at `/forgot-password`. The link works once and expires after 30 minutes. The endpoint gives the same answer whether or not the email has an account.
- **Password changed:** sent after a reset, or after a password change in Settings. Older sessions are signed out.

Only SHA-256 hashes of the tokens are stored. Sending runs in the background with a timeout per attempt (`EMAIL_REQUEST_TIMEOUT_MS`). Failed sends are retried with exponential backoff (`EMAIL_MAX_ATTEMPTS`, `EMAIL_RETRY_DELAY_MS`) on network errors, timeouts, 408, 429 and 5xx responses.

If the URL is empty, emails are written to the server console instead. Requests are sent as JSON `{ to_email, subject, content }`, built by `buildRequest()` in `backend/services/mailService.js`.

## Deploying to Render

ChatX deploys as **one Render Web Service**: Express serves the API and the built React app from the same URL.

| Setting | Value |
|---|---|
| Build Command | `npm run build` (installs backend + frontend, builds the frontend) |
| Start Command | `npm start` |

Environment variables (Render → *Environment*):

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Your Atlas URI. In Atlas → Network Access, allow `0.0.0.0/0`: Render has no fixed outbound IP on most plans. |
| `JWT_SECRET` | 32+ random characters (`openssl rand -hex 32`) |
| `CLIENT_URL` / `SERVER_URL` | Your Render URL, e.g. `https://chatx.onrender.com` |
| `STREAM_API_KEY` / `STREAM_API_SECRET` | From the Stream dashboard |
| `VERNATA_LABS_MAIL_API_URL` + `EMAIL_*` | Same values as your local `.env` |

Don't set `PORT` (Render provides it) or `VITE_*` variables: the frontend uses relative `/api` URLs when served by the API.

**Note:** Render's free disk is ephemeral. Uploaded profile and group pictures in `backend/uploads` are lost on each redeploy or restart. For lasting avatars, use a persistent disk or object storage such as S3 or Cloudinary. Chat attachments are unaffected because they're stored on Stream's CDN.
