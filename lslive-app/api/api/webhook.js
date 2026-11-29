import crypto from 'crypto';

const processedEvents = new Set();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const signature = req.headers['x-rina-signature'];
  const rawBody = JSON.stringify(req.body);
  const expected = crypto
    .createHmac('sha256', process.env.RINA_CLIENT_SECRET || '')
    .update(rawBody)
    .digest('hex');

  if (!signature || signature !== expected) {
    return res.status(401).json({ error: 'Geçersiz imza' });
  }

  const { id, status, metadata } = req.body;
  if (processedEvents.has(id)) {
    return res.status(200).json({ received: true, duplicate: true });
  }
  processedEvents.add(id);

  return res.status(200).json({ received: true, status, metadata });
}
