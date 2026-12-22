export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    const { endpoint } = req.query;
    if (!endpoint) {
        return res.status(400).json({ error: 'missing_endpoint' });
    }

    // Yalnızca uygulamanın kullandığı Rina adreslerine izin ver
    const allowed = ['servers', 'me', 'characters', 'me/active-character', 'phone/badge', 'notification/send-phone-notify'];
    if (!allowed.includes(String(endpoint).split('?')[0])) {
        return res.status(400).json({ error: 'endpoint_not_allowed' });
    }

    try {
        const targetUrl = `https://www.rina-roleplay.com/gateway/api/v2/${endpoint}`;
        const headers = { 'Accept': 'application/json' };
        if (req.headers.authorization) {
            headers['Authorization'] = req.headers.authorization;
        }

        // POST içeriğini (serverId vb.) Rina'ya aynen ilet
        let body;
        if (req.method === 'POST' && req.body) {
            headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
            body = typeof req.body === 'string' ? req.body : new URLSearchParams(req.body).toString();
        }

        const rinaRes = await fetch(targetUrl, {
            method: req.method,
            headers,
            body
        });

        const data = await rinaRes.json().catch(() => ({}));
        return res.status(rinaRes.status).json(data);
    } catch (err) {
        return res.status(500).json({ error: 'proxy_error', message: err.message });
    }
}
