import { env } from './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { errorHandler, notFound } from './middleware/error.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import streamRoutes from './routes/streamRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import callRoutes from './routes/callRoutes.js';

const app = express();
app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // the bundled frontend talks to Stream (REST, websockets, CDN images, WebRTC)
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        connectSrc: ["'self'", 'https:', 'wss:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        mediaSrc: ["'self'", 'blob:', 'https:'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https:'],
        fontSrc: ["'self'", 'data:', 'https:'],
        scriptSrc: ["'self'"],
        workerSrc: ["'self'", 'blob:'],
        frameSrc: ["'self'", 'https:'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: env.isProd ? [] : null,
      },
    },
  })
);
app.use(cors({ origin: env.clientUrls, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false, dotfiles: 'deny' }));
app.get('/api/health', (_req, res) => res.json({ success: true, db: mongoose.connection.readyState === 1 }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/stream', streamRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/calls', callRoutes);

// Serve the built React app (production / single-service deploys such as Render)
const WEB_DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../frontend/dist');
if (fs.existsSync(path.join(WEB_DIST, 'index.html'))) {
  app.use(express.static(WEB_DIST, { index: false, maxAge: '1h' }));
  // client-side routes (/chat/:id, /reset-password, ...) all load index.html
  app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => res.sendFile(path.join(WEB_DIST, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectDB();
  const server = app.listen(env.port);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE')
        err.message = `Port ${env.port} is already in use. Set a different PORT in backend/.env (on macOS, AirPlay Receiver uses 5000).`;
      reject(err);
    });
  });
  console.log(`ChatX API running on http://localhost:${env.port} (${env.nodeEnv})`);
  const shutdown = () => server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
