import crypto from 'crypto';

const timingSafeEqual = (a, b) => {
  const aBuf = Buffer.from(String(a));
  const bBuf = Buffer.from(String(b));
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
};

const parseSvixSignatures = (header) => {
  return String(header || '')
    .split(' ')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [version, ...rest] = part.split(',');
      return { version, signature: rest.join(',') };
    })
    .filter((x) => x.version && x.signature);
};

export const verifyClerkSvixSignature = ({ payload, headers, secret }) => {
  if (!secret) throw new Error('CLERK_WEBHOOK_SIGNING_SECRET is not configured');
  const svixId = headers['svix-id'];
  const svixTimestamp = headers['svix-timestamp'];
  const svixSignature = headers['svix-signature'];
  if (!svixId || !svixTimestamp || !svixSignature) {
    throw new Error('Missing Svix signature headers');
  }

  const ts = Number(svixTimestamp);
  if (!Number.isFinite(ts)) throw new Error('Invalid Svix timestamp');
  const now = Math.floor(Date.now() / 1000);
  const tolerance = 5 * 60; // 5 minutes
  if (Math.abs(now - ts) > tolerance) throw new Error('Svix timestamp outside tolerance');

  const secretBytes = Buffer.from(String(secret).replace(/^whsec_/, ''), 'base64');
  const signedContent = `${svixId}.${svixTimestamp}.${payload}`;
  const expected = crypto.createHmac('sha256', secretBytes).update(signedContent).digest('base64');
  const candidates = parseSvixSignatures(svixSignature).filter((s) => s.version === 'v1');
  const ok = candidates.some((c) => timingSafeEqual(c.signature, expected));
  if (!ok) throw new Error('Invalid webhook signature');
  return true;
};