const { readData, writeData, isAdmin } = require('./_data');

function clean(value, max = 800) {
  return String(value ?? '').trim().slice(0, max);
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    if (req.query?.check === '1') {
      return res.status(isAdmin(req) ? 200 : 401).json({ ok: isAdmin(req) });
    }
    try {
      const data = await readData();
      return res.status(200).json({ properties: data.properties });
    } catch (error) {
      return res.status(503).json({ error: 'Property storage is not ready.' });
    }
  }
  if (!isAdmin(req)) return res.status(401).json({ error: 'Admin access required.' });
  if (req.method === 'POST') {
    const body = req.body || {};
    const title = clean(body.title, 160);
    const price = Number(body.price);
    if (!title || !Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'Title and a positive price are required.' });
    }
    const item = {
      id: clean(body.id, 120) || `p_${Date.now()}`,
      title,
      area: clean(body.area, 120),
      type: clean(body.type, 60),
      beds: Math.max(0, Number(body.beds) || 0),
      price,
      rent: Math.max(0, Number(body.rent) || 0),
      size: Math.max(0, Number(body.size) || 0),
      dev: clean(body.dev, 160),
      status: body.status === 'offplan' ? 'offplan' : 'ready',
      done: clean(body.done, 120),
      desc: clean(body.desc, 1200),
      photos: Array.isArray(body.photos) ? body.photos.filter(x => typeof x === 'string').slice(0, 12) : [],
      photoIds: Array.isArray(body.photoIds) ? body.photoIds.filter(x => typeof x === 'string').slice(0, 12) : [],
      ts: Number(body.ts) || Date.now(),
      demo: false,
    };
    try {
      const data = await readData();
      const index = data.properties.findIndex(existing => existing.id === item.id);
      if (index >= 0) data.properties[index] = item;
      else data.properties.unshift(item);
      await writeData(data);
      return res.status(200).json({ property: item });
    } catch (error) {
      return res.status(503).json({ error: 'Property storage is not ready.' });
    }
  }
  if (req.method === 'DELETE') {
    const id = clean(req.query?.id, 120);
    if (!id) return res.status(400).json({ error: 'Property id is required.' });
    try {
      const data = await readData();
      data.properties = data.properties.filter(item => item.id !== id);
      await writeData(data);
      return res.status(200).json({ ok: true });
    } catch (error) {
      return res.status(503).json({ error: 'Property storage is not ready.' });
    }
  }
  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ error: 'Method not allowed.' });
};

