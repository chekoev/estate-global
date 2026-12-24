const { list, put } = require('@vercel/blob');

const DATA_PATH = 'chiko-estate/data.json';

function token() {
  return process.env.BLOB_READ_WRITE_TOKEN || '';
}

function isAdmin(req) {
  const expected = process.env.ADMIN_ACCESS_TOKEN || '';
  const supplied = req.headers['x-admin-token'] || '';
  return Boolean(expected && supplied && supplied === expected);
}

async function readData() {
  const blobs = await list({ prefix: DATA_PATH, limit: 10, token: token() });
  const blob = blobs.blobs.find(item => item.pathname === DATA_PATH);
  if (!blob) return { properties: [], leads: [] };
  const response = await fetch(blob.url, { headers: { Authorization: `Bearer ${token()}` } });
  if (!response.ok) throw new Error(`Blob read failed with ${response.status}`);
  const parsed = await response.json();
  return {
    properties: Array.isArray(parsed.properties) ? parsed.properties : [],
    leads: Array.isArray(parsed.leads) ? parsed.leads : [],
  };
}

async function writeData(data) {
  await put(DATA_PATH, JSON.stringify(data), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    token: token(),
  });
}

module.exports = { DATA_PATH, isAdmin, readData, writeData };

