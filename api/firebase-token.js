import crypto from 'node:crypto';

// Rina oturumunu doğrular ve karşılığında Firebase giriş jetonu üretir.
// Gizli anahtar yalnızca Vercel'deki FIREBASE_SERVICE_ACCOUNT değişkeninden okunur.

const AUDIENCE = 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit';
const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');

function createCustomToken(uid) {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    const now = Math.floor(Date.now() / 1000);
    const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
        iss: account.client_email,
        sub: account.client_email,
        aud: AUDIENCE,
        iat: now,
        exp: now + 3600,
        uid,
        claims: { rina: true }
    })}`;
    const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), account.private_key).toString('base64url');
    return `${unsigned}.${signature}`;
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    // Kurulum kontrolü: yalnızca "hazır mı" bilgisini döner, anahtarı asla göstermez
    if (req.method === 'GET') {
        try {
            createCustomToken('kontrol');
            return res.status(200).json({ hazir: true });
        } catch {
            return res.status(200).json({ hazir: false });
        }
    }
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'method_not_allowed' });
    }

    const authorization = req.headers.authorization || '';
    if (!authorization.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'missing_token' });
    }

    try {
        const meRes = await fetch('https://www.rina-roleplay.com/gateway/api/v2/me', {
            headers: { 'Accept': 'application/json', 'Authorization': authorization }
        });
        const me = await meRes.json().catch(() => ({}));
        const user = me.user || me.data || (me.AccountID ? me : null);
        const accountId = String((user && (user.AccountID || user.accountId || user.id)) || '');
        if (!meRes.ok || !accountId) {
            return res.status(401).json({ error: 'invalid_rina_session' });
        }
        let token;
        try {
            token = createCustomToken(`rina_${accountId}`);
        } catch {
            return res.status(500).json({ error: 'anahtar_hatali' });
        }
        return res.status(200).json({ token });
    } catch {
        return res.status(500).json({ error: 'token_error' });
    }
}
