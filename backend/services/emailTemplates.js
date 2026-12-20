const escape = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function layout(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#f4f3fb;font-family:Inter,Segoe UI,Arial,sans-serif;color:#2a2640">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:16px;padding:32px">
  <tr><td style="font-size:24px;font-weight:800;padding-bottom:16px">Chat<span style="color:#6d5efc">X</span></td></tr>
  <tr><td><h1 style="font-size:20px;margin:0 0 12px">${escape(title)}</h1>${bodyHtml}</td></tr>
  <tr><td style="padding-top:24px;font-size:12px;color:#8a86a0">If you didn't expect this email, you can ignore it.</td></tr>
  </table></td></tr></table></body></html>`;
}

const button = (url, label) =>
  `<p style="margin:24px 0"><a href="${escape(url)}" style="background:#6d5efc;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;display:inline-block">${escape(label)}</a></p>
   <p style="font-size:12px;color:#8a86a0;word-break:break-all">Or paste this link into your browser:<br>${escape(url)}</p>`;

export function welcomeEmail({ name, verifyUrl }) {
  const first = name.split(' ')[0];
  return {
    subject: 'Welcome to ChatX — please verify your email',
    html: layout(`Welcome to ChatX, ${first}!`, `<p>Your account is ready. You can chat, create groups and make audio or video calls with anyone on ChatX.</p>
      <p>Please confirm this is your email address:</p>${button(verifyUrl, 'Verify email')}<p style="font-size:13px;color:#8a86a0">This link expires in 24 hours.</p>`),
    text: `Welcome to ChatX, ${first}!\n\nVerify your email: ${verifyUrl}\n(This link expires in 24 hours.)`,
  };
}

export function verificationEmail({ name, verifyUrl }) {
  return {
    subject: 'Verify your ChatX email',
    html: layout(`Hi ${name.split(' ')[0]}, verify your email`, `<p>Confirm your email address to finish setting up ChatX.</p>${button(verifyUrl, 'Verify email')}<p style="font-size:13px;color:#8a86a0">This link expires in 24 hours.</p>`),
    text: `Verify your ChatX email: ${verifyUrl}\n(This link expires in 24 hours.)`,
  };
}

export function passwordResetEmail({ name, resetUrl }) {
  return {
    subject: 'Reset your ChatX password',
    html: layout('Reset your password', `<p>Hi ${escape(name.split(' ')[0])}, we received a request to reset your ChatX password.</p>${button(resetUrl, 'Choose a new password')}<p style="font-size:13px;color:#8a86a0">This link expires in 30 minutes and can be used once. If you didn't ask for this, your password stays unchanged.</p>`),
    text: `Reset your ChatX password: ${resetUrl}\n(This link expires in 30 minutes. If you didn't request it, ignore this email.)`,
  };
}

export function passwordChangedEmail({ name }) {
  return {
    subject: 'Your ChatX password was changed',
    html: layout('Password changed', `<p>Hi ${escape(name.split(' ')[0])}, the password for your ChatX account was just changed. If this wasn't you, reset your password right away.</p>`),
    text: 'Your ChatX password was just changed. If this was not you, reset your password immediately.',
  };
}
