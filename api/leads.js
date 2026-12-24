const { readData, writeData, isAdmin } = require('./_data');

module.exports = async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Admin access required.' });
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    const data = await readData();
    return res.status(200).json({ leads: data.leads });
  } catch (error) {
    return res.status(503).json({ error: 'Lead storage is not ready.' });
  }
};

