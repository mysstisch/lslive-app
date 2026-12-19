export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'method_not_allowed' });
    }

    try {
        const body = req.body && typeof req.body === 'object'
            ? new URLSearchParams(req.body).toString()
            : (typeof req.body === 'string' ? req.body : '');

        const rinaRes = await fetch('https://www.rina-roleplay.com/gateway/api/v2/oauth/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body
        });

        const data = await rinaRes.json().catch(() => ({}));
        return res.status(rinaRes.status).json(data);
    } catch (err) {
        return res.status(500).json({ error: 'proxy_error', error_description: err.message });
    }
}
