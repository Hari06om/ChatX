import { env } from '../config/env.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const retryable = (status) => status === 408 || status === 429 || status >= 500;

/**
 * Builds the HTTP request for the Vernata Labs Mail API, which requires
 * `to_email`, `subject` and `content` (the HTML body).
 */
function buildRequest({ to, subject, html }) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ to_email: to, subject, content: html }),
  };
}

/**
 * Sends one email with a per-attempt timeout and retries (exponential backoff)
 * on network errors, timeouts, 408, 429 and 5xx. 4xx errors are not retried.
 */
export async function sendMail(message) {
  const { apiUrl, timeoutMs, maxAttempts, retryDelayMs } = env.mail;
  if (!apiUrl) {
    console.info(`[mail] (not configured) to=${message.to} subject="${message.subject}"\n${message.text}`);
    return { skipped: true };
  }

  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(apiUrl, { ...buildRequest(message), signal: controller.signal });
      if (res.ok) return { ok: true, status: res.status };
      const body = await res.text().catch(() => '');
      lastError = Object.assign(new Error(`Mail API responded ${res.status}: ${body.slice(0, 200)}`), { status: res.status });
      if (!retryable(res.status)) break;
    } catch (err) {
      lastError = err.name === 'AbortError' ? new Error(`Mail API timed out after ${timeoutMs} ms`) : err;
    } finally {
      clearTimeout(timer);
    }
    if (attempt < maxAttempts) await sleep(retryDelayMs * 2 ** (attempt - 1));
  }
  throw lastError;
}

/** Fire-and-forget variant: email problems must never break the user's request. */
export function sendMailInBackground(message) {
  sendMail(message)
    .then((r) => !r.skipped && console.info(`[mail] sent "${message.subject}" to ${message.to} (${r.status})`))
    .catch((err) => console.error(`[mail] failed to send "${message.subject}" to ${message.to}:`, err.message));
}
