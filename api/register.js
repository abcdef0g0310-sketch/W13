const { getSql, ensureSchema, hashPassword, setSessionCookie } = require('./_db');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, name, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const rawPassword = String(password || '');

    if (!cleanEmail || !cleanName || rawPassword.length < 6) {
      return res.status(400).json({ error: '請填寫 Email、暱稱，且密碼至少 6 個字元' });
    }

    const sql = getSql();
    await ensureSchema(sql);

    const existing = await sql`SELECT id FROM members WHERE email = ${cleanEmail}`;
    if (existing.length > 0) {
      return res.status(409).json({ error: '這個 Email 已經註冊過了' });
    }

    const passwordHash = hashPassword(rawPassword);
    const inserted = await sql`
      INSERT INTO members (email, name, password_hash)
      VALUES (${cleanEmail}, ${cleanName}, ${passwordHash})
      RETURNING id, email, name
    `;

    const member = inserted[0];
    setSessionCookie(res, member);
    return res.status(201).json({ member });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: '註冊失敗，請稍後再試' });
  }
};
