const { getSession } = require('./_db');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ error: '尚未登入' });
  }
  return res.status(200).json({
    member: { id: session.id, email: session.email, name: session.name },
  });
};
