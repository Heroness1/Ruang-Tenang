// /api/submit.js
// Meneruskan refleksi ke Telegram hanya setelah peserta menyetujui pengiriman.

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
        console.error('Missing Telegram environment variables');
        return res.status(500).json({ error: 'Server not configured' });
    }

    let body = req.body;
    if (typeof body === 'string') {
        try { body = JSON.parse(body); }
        catch (err) { return res.status(400).json({ error: 'Invalid JSON' }); }
    }

    if (!body || body.consent !== true) {
        return res.status(400).json({ error: 'Consent required' });
    }

    const {
        displayName = '', birthDate = '', lifePath = '', readingTitle = '',
        q1 = '', q2 = '', q3 = '', q4 = '', q5 = '', q6 = '',
        submittedAt = new Date().toISOString()
    } = body;

    const clip = (value, max = 1200) => (value || '').toString().slice(0, max);
    const when = new Date(submittedAt).toLocaleString('id-ID', {
        dateStyle: 'medium', timeStyle: 'short'
    });

    const message = [
        '🌿 RUANG TENANG — NUMEROLOGI & REFLEKSI',
        '🕒 ' + when,
        '',
        'Nama panggilan: ' + (clip(displayName, 60) || '(tidak diisi)'),
        'Tanggal lahir: ' + (clip(birthDate, 10) || '(tidak diisi)'),
        'Life Path: ' + (clip(lifePath, 4) || '-') + (readingTitle ? ' · ' + clip(readingTitle, 80) : ''),
        '',
        '1) Cara mengambil keputusan:',
        clip(q1) || '(tidak diisi)',
        '',
        '2) Respons saat kecewa:',
        clip(q2) || '(tidak diisi)',
        '',
        '3) Sosok yang terlintas:',
        clip(q3) || '(tidak diisi)',
        '',
        '4) Hal yang membuat koneksi berarti:',
        clip(q4) || '(tidak diisi)',
        '',
        '5) Harapan dalam hubungan:',
        clip(q5) || '(tidak diisi)',
        '',
        '6) Hal yang ingin dijaga dalam diri:',
        clip(q6) || '(tidak diisi)'
    ].join('\n');

    try {
        const telegramRes = await fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/sendMessage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message })
        });
        const telegramData = await telegramRes.json();
        if (!telegramData.ok) {
            console.error('Telegram delivery failed:', telegramData);
            return res.status(502).json({ error: 'Failed to deliver message' });
        }
        return res.status(200).json({ ok: true });
    } catch (err) {
        console.error('Reflection submission failed:', err);
        return res.status(500).json({ error: 'Internal error' });
    }
}
