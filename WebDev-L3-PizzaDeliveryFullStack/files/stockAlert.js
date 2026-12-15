const cron = require('node-cron');
const InventoryItem = require('../models/InventoryItem');
const User = require('../models/User');
const { sendMail } = require('../utils/mailer');

// Emails the admin(s) once when an item drops below its threshold; re-arms when stock is refilled.
async function checkLowStock() {
  await InventoryItem.updateMany({ $expr: { $gte: ['$stock', '$threshold'] }, lowStockNotified: true }, { lowStockNotified: false });
  const low = await InventoryItem.find({ $expr: { $lt: ['$stock', '$threshold'] }, lowStockNotified: false });
  if (!low.length) return;
  const admins = await User.find({ role: 'admin' }).select('email');
  if (!admins.length) return;
  const lines = low.map(i => `- ${i.name} (${i.category}): ${i.stock} left, alert level ${i.threshold}`);
  await sendMail({
    to: admins.map(a => a.email).join(','),
    subject: `Low stock: ${low.length} item(s) need restocking`,
    text: `These items are below their stock threshold:\n\n${lines.join('\n')}`,
  });
  await InventoryItem.updateMany({ _id: { $in: low.map(i => i._id) } }, { lowStockNotified: true });
}

function startStockAlerts() {
  cron.schedule(process.env.ALERT_CRON || '*/5 * * * *', () => checkLowStock().catch(console.error));
  checkLowStock().catch(console.error);
}

module.exports = { checkLowStock, startStockAlerts };
