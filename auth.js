export default async function handler(req, res) {
  const { code, redirect_uri } = req.query;
  const clientId = process.env.RINA_CLIENT_ID;
  const clientSecret = process.env.RINA_CLIENT_SECRET;

  if (!code) {
    const state = Math.random().toString(36).substring(2);
    const authUrl = `https://www.rina-roleplay.com/gateway/api/v2/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirect_uri)}&scope=basic&state=${encodeURIComponent(state)}`;
    return res.redirect(authUrl);
  }

  const tokenParams = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri
  });

  const tokenRes = await fetch('https://www.rina-roleplay.com/gateway/api/v2/oauth/token', {
    method: 'POST',
    body: tokenParams
  });
  const tokenData = await tokenRes.json();

  if (!tokenData.access_token) {
    return res.status(401).json({ error: 'Token alınamadı', details: tokenData });
  }

  const charRes = await fetch('https://www.rina-roleplay.com/gateway/api/v2/me/active-character', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });
  const charData = await charRes.json();

  res.setHeader('Set-Cookie', `rina_token=${tokenData.access_token}; Path=/; Secure; HttpOnly; SameSite=None`);
  return res.status(200).json({ ok: true, character: charData, access_token: tokenData.access_token });
}
