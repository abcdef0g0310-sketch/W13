const { getSql, ensureSchema, verifyPassword, setSessionCookie } = require('./_db');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanEmail || !rawPassword) {
      return res.status(400).json({ error: '請輸入 Email 和密碼' });
    }

    const sql = getSql();
    await ensureSchema(sql);

    const rows = await sql`
      SELECT id, email, name, password_hash
      FROM members
      WHERE email = ${cleanEmail}
    `;

    if (rows.length === 0 || !verifyPassword(rawPassword, rows[0].password_hash)) {
      return res.status(401).json({ error: 'Email 或密碼錯誤' });
    }

    const member = { id: rows[0].id, email: rows[0].email, name: rows[0].name };
    setSessionCookie(res, member);
    return res.status(200).json({ member });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: '登入失敗，請稍後再試' });
  }
};
