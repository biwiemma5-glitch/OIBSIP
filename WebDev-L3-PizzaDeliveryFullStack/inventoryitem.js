const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  category: { type: String, enum: ['base', 'sauce', 'cheese', 'vegetable'], required: true },
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },          // in rupees
  stock: { type: Number, required: true, min: 0, default: 100 },
  threshold: { type: Number, required: true, min: 0, default: 20 },  // low-stock alert level
  lowStockNotified: { type: Boolean, default: false },       // used later by the stock-alert job
}, { timestamps: true });

inventorySchema.index({ category: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('InventoryItem', inventorySchema);