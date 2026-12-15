const { getSql, ensureSchema, getSession } = require('./_db');

module.exports = async function handler(req, res) {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ error: '請先登入' });
  }

  try {
    const sql = getSql();
    await ensureSchema(sql);

    if (req.method === 'GET') {
      const pets = await sql`
        SELECT id, name, species, size, notes, created_at
        FROM pets
        WHERE member_id = ${session.id}
        ORDER BY created_at DESC, id DESC
      `;
      return res.status(200).json({ pets });
    }

    if (req.method === 'POST') {
      const { name, species, size, notes } = req.body || {};
      const cleanName = String(name || '').trim();
      const cleanSpecies = String(species || '').trim();
      const cleanSize = String(size || '').trim();
      const cleanNotes = String(notes || '').trim();

      if (!cleanName || !cleanSpecies || !cleanSize) {
        return res.status(400).json({ error: '請填寫毛孩名字、種類和體型' });
      }

      const inserted = await sql`
        INSERT INTO pets (member_id, name, species, size, notes)
        VALUES (${session.id}, ${cleanName}, ${cleanSpecies}, ${cleanSize}, ${cleanNotes})
        RETURNING id, name, species, size, notes, created_at
      `;
      return res.status(201).json({ pet: inserted[0] });
    }

    if (req.method === 'DELETE') {
      const petId = Number(req.query?.id || req.body?.id);
      if (!Number.isInteger(petId) || petId <= 0) {
        return res.status(400).json({ error: '無效的毛孩編號' });
      }

      const deleted = await sql`
        DELETE FROM pets
        WHERE id = ${petId} AND member_id = ${session.id}
        RETURNING id
      `;

      if (deleted.length === 0) {
        return res.status(404).json({ error: '找不到這筆毛孩資料' });
      }
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Pets API error:', err);
    return res.status(500).json({ error: '資料庫操作失敗，請稍後再試' });
  }
};
