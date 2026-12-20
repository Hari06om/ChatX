# ChatX

ChatX is a full-stack, real-time chat and calling app built on the MERN stack. Registered users can message each other one-to-one, share images and files, and make peer-to-peer **audio and video calls** over WebRTC. The backend stores users, conversations, messages and call history in MongoDB.

## Features

**Accounts**
- Register with name, email, password and an optional profile picture. Log in and log out.
- JWT sessions kept in an **HTTP-only cookie**, so you stay logged in after a reload. Passwords are hashed with bcrypt (12 rounds).
- Profile page: change name, bio and picture. Settings page: change password.
- Live online/offline presence and "last seen".

**Messaging**
- Real-time one-to-one messaging over Socket.IO, with optimistic sending and a retry button when a send fails.
- Sent ✓ / delivered ✓✓ / read (blue ✓✓) indicators.
- Typing indicators, unread counts (also shown in the tab title) and a conversation list that updates live.
- Notifications: an in-app toast, a sound, and optional desktop notifications when the tab is in the background.
- Image and file attachments (up to 10 MB; the file type is checked on the server). Images open in a lightbox.
- Emoji picker, plus drag-and-drop and paste to attach files.
- Infinite scroll through older messages, using cursor pagination.
- Search people and existing conversations, including the text of each conversation's last message.

**Calls (WebRTC)**
- One-to-one audio and video calls started from any chat, or from call history to call someone back.
- Incoming-call popup with Accept and Reject, plus a ringtone.
- Call screen states: Connecting, Ringing, Connected (with a live timer), Reconnecting and Ended.
- Mute, camera on/off, and front/rear camera switch on devices that have more than one camera.
- Full-screen remote video with a floating local preview. Calls can be minimised so you can keep chatting during them.
- Missed, rejected and busy calls are handled. Unanswered calls time out after 30 s.
- If the network drops, ChatX first tries an ICE restart. It ends the call cleanly only if the restart fails.
- Media tracks are stopped and the peer connection is closed after every call.
- **Call history** with All / Missed / Audio / Video filters and durations.

**UI**
- Responsive layout for desktop, tablet and mobile (single-pane navigation on phones). Light and dark themes.
- Custom DaisyUI themes, skeleton loaders, empty states, toasts and confirmation dialogs.
- Accessible labels on every icon button.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19 + Vite, Tailwind CSS v4, DaisyUI 5, Lucide React, React Router 7, Axios, Socket.IO client, Context API |
| Backend | Node.js, Express 5, Mongoose, Socket.IO, jsonwebtoken, bcryptjs, Multer, express-validator, helmet, express-rate-limit, dotenv |
| Realtime media | WebRTC (`getUserMedia`, `RTCPeerConnection`, `RTCSessionDescription`, `RTCIceCandidate`), with Socket.IO for signalling |

## Architecture

```
┌──────────── Browser (React) ────────────┐        ┌──────────── Node.js ────────────┐
│ AuthContext ─ Axios (cookie) ───────────┼─REST──▶│ Express routes → controllers     │
│ SocketContext ─ socket.io-client ───────┼─WS────▶│ Socket.IO (JWT auth middleware)  │
│ ChatContext  (conversations, unread)    │        │   ├ chatHandlers  (msg/typing)   │
│ CallContext  (RTCPeerConnection) ◀──────┼─SDP/ICE┤   └ callHandlers  (signalling)   │
│                                         │        │ services/ (shared business logic)│──▶ MongoDB
└───────────────┬─────────────────────────┘        └──────────────────────────────────┘
                │  media (peer-to-peer, never touches the server or DB)
                ▼  via STUN / TURN
           other browser
```

- The REST API and the socket handlers call the **same service functions** (`backend/services/*`). For example, `createMessage` handles both `POST /api/messages` and the `message:send` socket event, so validation, authorization and side effects live in one place.
- Each user joins a private Socket.IO room, `user:<id>`, so events reach every tab that user has open.
- WebRTC signalling is relayed only to the socket that owns the other side of the call. The server refuses signalling from anyone who isn't part of the call.

```
ChatX/
├── backend/
│   ├── config/        env validation, MongoDB connection
│   ├── controllers/   thin HTTP handlers
│   ├── middleware/    auth (JWT), validation, uploads, error handling
│   ├── models/        User, Conversation, Message, Call
│   ├── routes/        /api/auth, /users, /conversations, /messages, /calls
│   ├── services/      conversation, message and call business logic
│   ├── sockets/       Socket.IO auth, presence, chat and call handlers
│   ├── utils/         ApiError, tokens, responses, file helpers
│   └── server.js
└── frontend/
    └── src/
        ├── components/{chat,calls,common,layout}
        ├── context/   Auth, Socket, Chat, Call, Settings, Toast, Confirm
        ├── hooks/     useMessages, useTypingEmitter, useUserSearch, useDebounce
        ├── pages/     Login, Register, Dashboard, Chat, Profile, Settings, CallHistory
        ├── services/  api.js (Axios), socket.js
        └── utils/     formatting, sounds
```

## Prerequisites

- **Node.js 20+** (tested on Node 24) and npm
- **MongoDB 6+**, running locally or on MongoDB Atlas
- A modern browser. Camera and microphone only work on **`localhost` or HTTPS**.

## Installation

```bash
git clone <your-repo-url> ChatX
cd ChatX

# backend
cd backend
npm install
cp .env.example .env        # then edit .env (see below)

# frontend
cd ../frontend
npm install
cp .env.example .env
```

Dependencies, in case you are setting the project up from scratch:

```bash
# backend
npm i express mongoose socket.io jsonwebtoken bcryptjs dotenv multer cors cookie-parser helmet express-rate-limit express-validator
# frontend
npm i react-router-dom axios socket.io-client lucide-react emoji-picker-react
npm i -D tailwindcss @tailwindcss/vite daisyui
```

## Environment variables

### `backend/.env`

| Variable | Required | Description |
|---|---|---|
| `PORT` | no (5000) | API port |
| `NODE_ENV` | no | `development` or `production`. In production, cookies become `Secure; SameSite=None` and a JWT secret of at least 32 characters is enforced. |
| `MONGODB_URI` | **yes** | e.g. `mongodb://127.0.0.1:27017/chatx` |
| `JWT_SECRET` | **yes** | Long random string. Generate one with `openssl rand -hex 32`. |
| `JWT_EXPIRES_IN` | no (7d) | Token lifetime |
| `CLIENT_URL` | **yes** | Frontend origin(s), comma-separated. Used for CORS. |
| `STUN_SERVER_URL` | no | Defaults to `stun:stun.l.google.com:19302` |
| `TURN_SERVER_URL` / `TURN_USERNAME` / `TURN_PASSWORD` | no | See [WebRTC configuration](#webrtc-configuration) |

The server checks the required variables at startup and exits with a clear message if any are missing.

### `frontend/.env`

| Variable | Example |
|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | `http://localhost:5000` |

Only `VITE_*` variables reach the browser, so never put secrets in them. Real `.env` files are git-ignored. Only the `.env.example` files are committed.

> **macOS note:** AirPlay Receiver listens on port **5000**. If the API reports that the port is in use, set `PORT=5001` in `backend/.env` and change both URLs in `frontend/.env` to `5001`. You can also turn off AirPlay Receiver under System Settings → General → AirDrop & Handoff.

## MongoDB setup

- **Local (macOS):** `brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community`
- **Docker:** `docker run -d --name chatx-mongo -p 27017:27017 mongo:7`
- **Atlas:** create a free cluster, add your IP to the access list, and set `MONGODB_URI` to its connection string.

You don't need to create the collections or indexes yourself: Mongoose creates them on first run. The indexes are:
`users.email` (unique), `users` text(name, email), `conversations{participants, updatedAt}`, `messages{conversation, createdAt}`, `messages{receiver, isRead}`, `calls{caller, createdAt}`, `calls{receiver, createdAt}`.

## Running

```bash
# terminal 1
cd backend && npm run dev      # http://localhost:5000  (node --watch)
# terminal 2
cd frontend && npm run dev     # http://localhost:5173
```

To try chat and calls, open two browsers, or a normal window and a private/incognito window, and register **two different accounts**.

Production build: `cd frontend && npm run build` outputs static files to `frontend/dist`. To run the API in production, use `NODE_ENV=production npm start` in `backend`.

## REST API

Base URL: `/api`. Every endpoint except register and login requires the auth cookie (or `Authorization: Bearer <token>`).

Responses use one shape: `{ "success": true, "data": {...} }`. Errors look like `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | multipart: `name`, `email`, `password`, optional `profilePicture`. Rate-limited. Sets cookie. Returns `201 {user}`. |
| POST | `/auth/login` | `{email, password}`. Rate-limited (20 per 15 min). Sets cookie. |
| POST | `/auth/logout` | Clears the cookie. |
| GET | `/auth/me` | Current user. |
| GET | `/users?search=` | Search other users by name or email (max 50). |
| GET | `/users/:id` | Public profile. |
| PUT | `/users/profile` | multipart: `name`, `bio`, `profilePicture`, `removePicture=true`, `currentPassword` + `newPassword`. |
| GET | `/conversations` | Your conversations, newest first, with `lastMessage` and `unreadCount`. |
| POST | `/conversations` | `{userId}`. Finds or creates the 1-to-1 conversation. |
| GET | `/conversations/:id` | Participants only (`403` otherwise). |
| GET | `/messages/:conversationId?limit=30&before=<ISO date>` | Cursor-paginated history. Returns `{messages, hasMore}`. |
| POST | `/messages` | multipart: `conversationId`, `content`, optional `attachment` (≤ 10 MB; images, PDF, Office files, txt, zip, mp3, mp4). |
| PUT | `/messages/:id/read` | Marks this message, and earlier ones in the same conversation, as read. Receiver only. |
| PUT | `/messages/conversation/:conversationId/read` | Marks the whole conversation as read. |
| GET | `/calls?page=&limit=&type=audio\|video&status=completed\|missed\|rejected\|failed` | Your call history. |
| GET | `/calls/:id` | One call. Caller or receiver only. |
| GET | `/calls/ice-servers` | STUN/TURN configuration for WebRTC. Authenticated users only. |
| GET | `/health` | Liveness check plus DB state. |

## Socket.IO events

The socket handshake is authenticated with the same JWT, read from the HTTP-only cookie (or `auth.token`). Unauthenticated sockets are rejected.

| Event | Direction | Payload |
|---|---|---|
| `users:online` | S→C | `[userId]`, sent on connect |
| `user:online` / `user:offline` | S→C | `{userId}` / `{userId, lastSeen}` |
| `message:send` | C→S (ack) | `{conversationId, content, tempId}` → `{ok, message, tempId}` |
| `message:receive` | S→C | full message, sent to both participants (and all their tabs) |
| `message:delivered` | S→C | `{messageIds, deliveredAt}`, sent to the sender when the receiver comes online |
| `message:read` | C→S / S→C | `{conversationId}` / `{conversationId, messageIds, readAt, readBy}` |
| `typing:start` / `typing:stop` | C→S→C | `{conversationId}`, relayed to the other participant only |
| `call:initiate` | C→S (ack) | `{receiverId, callType}` → `{ok, callId}` or `{ok:false, error}` (offline / busy) |
| `call:incoming` | S→C | `{callId, caller, callType}` |
| `call:accept` / `call:reject` | C→S→C | `{callId}` |
| `call:offer` / `call:answer` | C→S→C | `{callId, sdp}` |
| `call:ice-candidate` | C→S→C | `{callId, candidate}` |
| `call:end` | C→S→C | `{callId, reason?}`. The server stores `completed` with the duration. |
| `call:missed` | S→C | sent on ring timeout (30 s), when the caller cancels, when the receiver is offline or busy, or when the caller disconnects |

Server-side call rules:
- A user can be in only one call at a time.
- Only the call's two participants can send signalling for it.
- If a participant's socket disconnects, the call ends and is recorded.

## WebRTC configuration

- The browser gets its ICE servers from `GET /api/calls/ice-servers`, which builds the list from `STUN_SERVER_URL` and `TURN_*`. Credentials are never bundled into the frontend.
- **STUN alone** works when both peers are on the same network or behind ordinary home NATs. On corporate, university, hotel or some mobile networks (symmetric NAT or strict firewalls), calls **will fail to connect without a TURN server**. ChatX shows "Connection failed… a TURN server may be required" when that happens.
- **Setting up TURN** (pick one):
  - *Managed:* Metered.ca, Twilio Network Traversal or Xirsys. Copy the URL, username and credential into `backend/.env`.
  - *Self-hosted coturn* (on a VPS with a public IP):
    ```bash
    sudo apt install coturn
    # /etc/turnserver.conf
    listening-port=3478
    fingerprint
    lt-cred-mech
    user=chatx:strongpassword
    realm=yourdomain.com
    external-ip=<PUBLIC_IP>
    ```
    Open UDP/TCP 3478 and the relay port range (49152–65535/udp), then set:
    ```
    TURN_SERVER_URL=turn:yourdomain.com:3478
    TURN_USERNAME=chatx
    TURN_PASSWORD=strongpassword
    ```
- Testing between **two devices** on your LAN needs HTTPS for the frontend, because browsers block the camera on insecure origins other than `localhost`. Use a tunnel (ngrok or Cloudflare Tunnel) or `vite --host` with a certificate. Add the new origin to `CLIENT_URL` and update both `frontend/.env` URLs to match.
- Audio and video go directly between the peers and are **never** stored. MongoDB only stores call metadata.

## Security notes

- Passwords are hashed with bcrypt and excluded from every query (`select: false`).
- JWTs are stored in an HTTP-only, SameSite cookie. In production the cookie is also `Secure`.
- Inputs are validated with express-validator. Mongo ids are checked before queries, and regex search input is escaped.
- The auth endpoints are rate-limited. Helmet sets security headers, and CORS only allows `CLIENT_URL`.
- Uploads are checked against an allowlist of MIME types and size limits, and saved under randomised filenames. Orphaned files are deleted when a request fails.
- Every conversation, message and call query is scoped to its participants (`403` for anyone else). Socket handlers enforce the same rules.
- **Known limitation:** uploaded files are served from `/uploads/<random-name>`. Their URLs can't be guessed, but they aren't behind authentication. For production, move them to private object storage (S3, R2) with signed URLs.

## Testing

During development, the app was checked with two kinds of automated tests. Both used an in-memory MongoDB and **two separate user accounts**:

1. **API and socket tests (38 checks):** registration and validation, duplicate emails, login and logout, `/me`, user search, conversation access control (an outsider gets `403`), typing, real-time delivery, read receipts, unread counts, pagination, attachments and file-type rejection, the full call signalling flow (initiate, busy, accept, offer/answer/ICE relay, end, reject), blocking signalling injection by outsiders, call history and duration, and offline presence.
2. **Browser tests (24 checks, headless Chromium with a fake camera and mic):** register through the UI, session persisting after a reload, search and open a chat, online status, unread badge, live message delivery, read receipt, typing indicator, image attachment, incoming video-call popup, a **WebRTC call connecting with remote and local video rendering**, mute and camera toggles, ending the call on both sides and releasing media, rejecting an audio call, call history, profile update, dark theme, mobile layout, offline presence, and logout with protected-route redirect.

Manual checklist for real devices: grant camera and mic permissions, test calls across two networks (this needs TURN), and use the camera switch on a phone.
