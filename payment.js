export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { amount, diamonds, playerId, playerName, idempotencyKey } = req.body;

  const response = await fetch('https://www.rina-roleplay.com/gateway/api/v2/banking/initiate-payment', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': process.env.RINA_CLIENT_ID,
      'X-Client-Secret': process.env.RINA_CLIENT_SECRET
    },
    body: JSON.stringify({
      amount: Number(amount),
      description: `LSLive ${diamonds} Elmas (${playerName} #${playerId})`,
      idempotencyKey: idempotencyKey || `lslive_${playerId}_${Date.now()}`,
      metadata: { playerId, diamonds }
    })
  });

  const data = await response.json();
  return res.status(response.status).json(data);
}
