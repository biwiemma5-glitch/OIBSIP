require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const InventoryItem = require('./models/InventoryItem');

const MENU = {
  base: [['Classic Hand-Tossed', 80], ['Thin Crust', 70], ['Cheese Burst', 120], ['Whole Wheat', 90], ['Gluten-Free', 130]],
  sauce: [['Tomato Basil', 20], ['Spicy Arrabbiata', 25], ['Creamy Alfredo', 30], ['Smoky BBQ', 25], ['Pesto', 35]],
  cheese: [['Mozzarella', 40], ['Cheddar', 45], ['Parmesan', 50], ['Vegan Cheese', 60]],
  vegetable: [['Onion', 10], ['Capsicum', 10], ['Mushroom', 20], ['Black Olives', 20], ['Sweet Corn', 15], ['Tomato', 10], ['Jalapeño', 15], ['Paneer', 30]],
};

async function main() {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in server/.env');
  await mongoose.connect(MONGO_URI);

  // Existing items keep their stock; only missing ones are added
  for (const [category, items] of Object.entries(MENU)) {
    for (const [name, price] of items) {
      await InventoryItem.updateOne({ category, name }, { $setOnInsert: { price, stock: 100, threshold: 20 } }, { upsert: true });
    }
  }
  console.log('Inventory ready:', await InventoryItem.countDocuments(), 'items');

  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (await User.findOne({ email })) {
    console.log('Admin already exists:', email);
  } else {
    await User.create({ name: 'Admin', email, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'admin', isVerified: true });
    console.log('Admin created:', email);
  }
  await mongoose.disconnect();
}

main().catch(err => { console.error(err.message); process.exit(1); });