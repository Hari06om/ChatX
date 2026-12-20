import dotenv from 'dotenv';
dotenv.config();

const required = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL', 'STREAM_API_KEY', 'STREAM_API_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production');
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: process.env.CLIENT_URL.split(',').map((s) => s.trim()),
  streamApiKey: process.env.STREAM_API_KEY,
  streamApiSecret: process.env.STREAM_API_SECRET,
  // public origin of this API, used to build absolute avatar URLs that Stream can display
  mail: {
    apiUrl: process.env.VERNATA_LABS_MAIL_API_URL || '',
    timeoutMs: Number(process.env.EMAIL_REQUEST_TIMEOUT_MS) || 10000,
    maxAttempts: Math.max(Number(process.env.EMAIL_MAX_ATTEMPTS) || 3, 1),
    retryDelayMs: Number(process.env.EMAIL_RETRY_DELAY_MS) || 200,
  },
  serverUrl: process.env.SERVER_URL || `http://localhost:${Number(process.env.PORT) || 5000}`,
};
