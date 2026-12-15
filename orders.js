const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Razorpay = require('razorpay');
const Order = require('../models/Order');
const InventoryItem = require('../models/InventoryItem');
const { requireAuth, requireRole } = require('../middleware/auth');
const { checkLowStock } = require('../jobs/stockAlert');

const router = express.Router();
router.use(requireAuth, requireRole('user'));

// Step 1 of payment: validate the pizza, price it on the server, create a Razorpay order
router.post('/checkout', async (req, res, next) => {
  try {
    const { base, sauce, cheese, vegetables } = req.body;
    const veg = Array.isArray(vegetables) ? vegetables : [];
    const ids = [base, sauce, cheese, ...veg];
    if (ids.some(id => !mongoose.isValidObjectId(id)) || new Set(ids).size !== ids.length) {
      return res.status(400).json({ message: 'Choose a base, a sauce, a cheese and your vegetables.' });
    }
    const found = await InventoryItem.find({ _id: { $in: ids } });
    const cat = id => found.find(i => String(i._id) === String(id))?.category;
    if (found.length !== ids.length || cat(base) !== 'base' || cat(sauce) !== 'sauce' || cat(cheese) !== 'cheese' || veg.some(id => cat(id) !== 'vegetable')) {
      return res.status(400).json({ message: 'One of the chosen ingredients is not valid.' });
    }
    const soldOut = found.find(i => i.stock < 1);
    if (soldOut) return res.status(409).json({ message: `${soldOut.name} is out of stock. Please choose another.` });
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ message: 'Payments are not configured on the server.' });
    }

    const total = found.reduce((sum, i) => sum + i.price, 0);
    const rz = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const rzOrder = await rz.orders.create({ amount: total * 100, currency: 'INR', receipt: `pizza_${Date.now()}` });
    const order = await Order.create({
      user: req.user._id, total, razorpayOrderId: rzOrder.id,
      items: found.map(i => ({ item: i._id, category: i.category, name: i.name, price: i.price })),
    });
    res.json({ orderId: order._id, razorpayOrderId: rzOrder.id, amount: rzOrder.amount, currency: 'INR', keyId: process.env.RAZORPAY_KEY_ID });
  } catch (err) { next(err); }
});

// Step 2: confirm the payment signature, then mark paid and reduce stock
router.post('/verify', async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if ([razorpay_order_id, razorpay_payment_id, razorpay_signature].some(v => typeof v !== 'string')) {
      return res.status(400).json({ message: 'Payment details are missing.' });
    }
    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id, user: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.paid) return res.json({ order });

    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    const a = Buffer.from(expected), b = Buffer.from(razorpay_signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ message: 'Payment could not be verified.' });
    }
    order.paid = true;
    order.razorpayPaymentId = razorpay_payment_id;
    await order.save();
    await InventoryItem.updateMany({ _id: { $in: order.items.map(i => i.item) }, stock: { $gt: 0 } }, { $inc: { stock: -1 } });
    checkLowStock().catch(console.error);
    res.json({ order });
  } catch (err) { next(err); }
});

router.get('/mine', async (req, res, next) => {
  try {
    res.json({ orders: await Order.find({ user: req.user._id, paid: true }).sort({ createdAt: -1 }) });
  } catch (err) { next(err); }
});

module.exports = router;
