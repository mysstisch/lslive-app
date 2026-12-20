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
        // Gelen veriyi obje olarak ayrıştır (JSON veya form-urlencoded gelebilir)
        let incoming = {};
        if (req.body && typeof req.body === 'object') {
            incoming = req.body;
        } else if (typeof req.body === 'string') {
            try {
                incoming = JSON.parse(req.body);
            } catch {
                incoming = Object.fromEntries(new URLSearchParams(req.body));
            }
        }

        const params = new URLSearchParams();
        params.append('grant_type', incoming.grant_type || 'authorization_code');
        if (incoming.code) params.append('code', incoming.code);
        if (incoming.redirect_uri) {
            params.append('redirect_uri', incoming.redirect_uri);
        } else {
            params.append('redirect_uri', 'https://lslive-app.vercel.app/auth/rina');
        }
        if (incoming.code_verifier) params.append('code_verifier', incoming.code_verifier);
        if (incoming.refresh_token) params.append('refresh_token', incoming.refresh_token);

        // Client ID ve Client Secret'ı doğrudan Vercel Environment Variables'tan güvenli şekilde al
        const clientId = process.env.RINA_CLIENT_ID || 'lslive';
        const clientSecret = process.env.RINA_CLIENT_SECRET || incoming.client_secret;

        params.append('client_id', clientId);
        if (clientSecret) {
            params.append('client_secret', clientSecret);
        }

        const rinaRes = await fetch('https://www.rina-roleplay.com/gateway/api/v2/oauth/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json'
            },
            body: params.toString()
        });

        const text = await rinaRes.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch {
            data = { raw_response: text };
        }

        return res.status(rinaRes.status).json(data);
    } catch (err) {
        return res.status(500).json({ error: 'proxy_error', error_description: err.message });
    }
}
