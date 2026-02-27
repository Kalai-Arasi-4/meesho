const fs = require('fs');
const path = require('path');
const vm = require('vm');
const connectDB = require('./config/db');
const Product = require('./models/Product');

async function loadMensData() {
  const filePath = path.join(__dirname, '..', 'Meesho', 'components', 'mens.js');
  const src = fs.readFileSync(filePath, 'utf8');
  const m = src.match(/var\s+MensData\s*=\s*(\[[\s\S]*?\]);/);
  if (!m) throw new Error('Could not find MensData array in mens.js');
  const arrCode = m[1];

  const sandbox = { result: null };
  vm.createContext(sandbox);
  const script = new vm.Script('result = ' + arrCode);
  script.runInContext(sandbox);
  return sandbox.result;
}

async function seed() {
  try {
    // Allow fallback to local Mongo if env not set
    process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/meeshoDB';

    await connectDB();

    const arr = await loadMensData();
    console.log('Found', arr.length, 'items in mens.js');

    let upserted = 0;
    for (const p of arr) {
      const doc = {
        name: p.name || 'Untitled',
        price: Number(p.price) || 0,
        image: p.image || p.image_url || '',
        category: (p.tags && typeof p.tags === 'string') ? p.tags.split(' ')[0] : 'Men',
        rating: p.rating || 0,
        review: p.review || '',
        description: p.discount || p.description || ''
      };

      const res = await Product.updateOne({ name: doc.name }, { $set: doc }, { upsert: true });
      if (res.upsertedId || res.modifiedCount || res.upsertedCount) upserted++;
    }

    console.log(`Seeding complete. Upserted/updated ${upserted} products.`);
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

seed();
