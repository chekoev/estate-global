const { readData, writeData } = require('./_data');

function clean(value, max = 1200) {
  return String(value ?? '').trim().slice(0, max);
}

async function sendTelegram(lead) {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  const chatId = process.env.TELEGRAM_CHAT_ID || '';
  if (!token || !chatId) throw new Error('Telegram is not configured.');
  const message = [
    '🏠 CHIKO ESTATE · Новая заявка',
    '',
    `Имя: ${lead.name}`,
    `Контакт: ${lead.contact}`,
    `Запрос: ${lead.msg || 'Не указан'}`,
    `Страница: ${lead.page || 'estate-global-chiki7.vercel.app'}`,
    `Время: ${new Date(lead.ts).toLocaleString('ru-RU', { timeZone: 'Asia/Dubai' })}`,
  ].join('\n');
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: message, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Telegram returned ${response.status}`);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const body = req.body || {};
  const lead = {
    id: `lead_${Date.now()}`,
    name: clean(body.name, 160),
    contact: clean(body.contact, 240),
    msg: clean(body.msg, 1200),
    page: clean(body.page, 240),
    ts: Date.now(),
  };
  if (!lead.name || !lead.contact) return res.status(400).json({ error: 'Name and contact are required.' });
  try {
    await sendTelegram(lead);
    const data = await readData();
    data.leads.unshift({ ...lead, telegram: true });
    await writeData(data);
    return res.status(200).json({ ok: true, leadId: lead.id });
  } catch (error) {
    return res.status(503).json({ error: 'Не удалось отправить заявку в Telegram.' });
  }
};

