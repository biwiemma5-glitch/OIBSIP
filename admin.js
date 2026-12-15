const express = require('express');
const mongoose = require('mongoose');
const InventoryItem = require('../models/InventoryItem');
const Order = require('../models/Order');
const { requireAuth, requireRole } = require('../middleware/auth');
const { checkLowStock } = require('../jobs/stockAlert');

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

router.get('/inventory', async (req, res, next) => {
  try { res.json({ items: await InventoryItem.find().sort({ category: 1, name: 1 }) }); } catch (err) { next(err); }
});

// Manual stock update and configurable alert threshold
router.patch('/inventory/:id', async (req, res, next) => {
  try {
    const { stock, threshold } = req.body;
    const okInt = v => v === undefined || (Number.isInteger(v) && v >= 0);
    if (!okInt(stock) || !okInt(threshold)) return res.status(400).json({ message: 'Stock and threshold must be whole numbers, 0 or more.' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Item not found.' });
    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found.' });
    if (stock !== undefined) item.stock = stock;
    if (threshold !== undefined) item.threshold = threshold;
    await item.save();
    checkLowStock().catch(console.error);
    res.json({ item });
  } catch (err) { next(err); }
});

router.get('/orders', async (req, res, next) => {
  try {
    res.json({ orders: await Order.find({ paid: true }).sort({ createdAt: -1 }).populate('user', 'name email') });
  } catch (err) { next(err); }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!Order.STATUSES.includes(status)) return res.status(400).json({ message: 'Unknown status.' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Order not found.' });
    const order = await Order.findOneAndUpdate({ _id: req.params.id, paid: true }, { status }, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json({ order });
  } catch (err) { next(err); }
});

module.exports = router;
