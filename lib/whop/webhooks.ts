import crypto from 'crypto';

export function verifyWhopWebhookSignature(params: {
  payload: string;
  signature: string;
  secret: string;
}): boolean {
  const { payload, signature, secret } = params;
  if (!secret || !signature) return false;
  try {
    const expected = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expected, 'utf8')
    );
  } catch {
    return false;
  }
}
