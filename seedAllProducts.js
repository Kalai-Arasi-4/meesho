const fs = require('fs');
const path = require('path');
const vm = require('vm');
const connectDB = require('./config/db');
const Product = require('./models/Product');

// Robust array extraction that handles comments and strings
async function loadArrayFromFile(relPath, varNames) {
  const filePath = path.join(__dirname, '..', 'Meesho', 'components', relPath);
  const src = fs.readFileSync(filePath, 'utf8');

  for (const name of varNames) {
    // Try running the whole file in a sandbox first
    const fileSandbox = {
      localStorage: { setItem: function(k,v){ this[k]=v; }, getItem: function(k){ return this[k]; } },
      console: { log: function(){}, warn: function(){}, error: function(){} },
      window: { addEventListener: function(){} },
      document: { 
        querySelector: function(){ return { innerHTML: '' }; },
        getElementById: function(){ return { value: '' }; }
      },
      fetch: function(){ return Promise.resolve({ json: function(){} }); },
      Error: Error,
      Promise: Promise
    };
    Object.assign(fileSandbox, { window: fileSandbox });
    vm.createContext(fileSandbox);
    try {
      // First try to run just the array declaration and assignment
      const arrayPart = src.split('localStorage.setItem')[0]; // Take everything before localStorage calls
      const script = new vm.Script(arrayPart, { filename: relPath });
      script.runInContext(fileSandbox);
      if (fileSandbox[name]) {
        console.log(`Found ${name} array with ${fileSandbox[name].length} items`);
        return fileSandbox[name];
      }
    } catch (e) {
      if (process.env.DEBUG) {
        console.warn(`VM execution failed for ${relPath}, falling back to extraction:`, e.message);
      }
    }

    // Fallback: robust extraction using bracket matching and skipping strings/comments
    const idx = src.indexOf('var ' + name);
    if (idx === -1) continue;
    const start = src.indexOf('[', idx);
    if (start === -1) continue;

    let i = start;
    let depth = 0;
    let inString = false;
    let stringChar = null;
    let escape = false;
    let inLineComment = false;
    let inBlockComment = false;

    for (; i < src.length; i++) {
      const ch = src[i];
      const next = src[i + 1];

      if (inLineComment) {
        if (ch === '\\n') inLineComment = false;
        continue;
      }
      if (inBlockComment) {
        if (ch === '*' && next === '/') { inBlockComment = false; i++; }
        continue;
      }

      if (inString) {
        if (escape) { escape = false; continue; }
        if (ch === '\\') { escape = true; continue; }
        if (ch === stringChar) { inString = false; stringChar = null; }
        continue;
      }

      // start comments
      if (ch === '/' && next === '/') { inLineComment = true; i++; continue; }
      if (ch === '/' && next === '*') { inBlockComment = true; i++; continue; }

      // start string
      if (ch === '"' || ch === "'" || ch === '\`') { inString = true; stringChar = ch; continue; }

      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) {
          const arrCode = src.slice(start, i + 1);
          const sandbox = { result: null };
          vm.createContext(sandbox);
          const script = new vm.Script('result = ' + arrCode);
          script.runInContext(sandbox);
          return sandbox.result;
        }
      }
    }
  }

  throw new Error(`None of variables ${varNames.join(', ')} found or parseable in ${relPath}`);
}

function looksLikeWomen(item) {
  if (!item) return false;
  const name = (item.name || item.title || '').toString().toLowerCase();
  const tags = (item.tags || item.type || '').toString().toLowerCase();
  const img = (item.image_url || item.img || item.image || '').toString().toLowerCase();
  
  if (name.includes('women') || name.includes("women's") || 
      tags.includes('women') || tags.includes('woman')) return true;
  
  const types = ['kurta','dress','jeans','saree','footwear','makeup','watch','sho',
                'women','dress','tights','leggings','heels'];
  for(const t of types) {
    if (tags.includes(t) || name.includes(t) || img.includes(t)) return true;
  }
  return false;
}

async function seed() {
  try {
    process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/meeshoDB';
    await connectDB();
    console.log('✅ MongoDB Connected Successfully');
    let totalUpserted = 0;

    // Load and process men's products
    try {
      const mensArr = await loadArrayFromFile('mens.js', ['MensData']);
      console.log('Found', mensArr.length, 'items in mens.js');
      
      for (const p of mensArr) {
        const doc = {
          name: p.name || 'Untitled Men Product',
          price: Number(p.price) || Number((p.price || '').toString().replace(/[^0-9.]/g,'')) || 0,
          image: p.image || p.image_url || '',
          category: 'Men',
          rating: p.rating || 0,
          review: p.review || '',
          description: p.description || p.discount || ''
        };
        const res = await Product.updateOne({ name: doc.name }, { $set: doc }, { upsert: true });
        if (res.upsertedId || res.modifiedCount || res.upsertedCount) totalUpserted++;
      }
    } catch (err) {
      console.warn('Error processing mens.js:', err.message);
    }

    // Load and process jewellery products
    try {
      const jewelleryArr = await loadArrayFromFile('jewellery.js', ['jewellelry', 'jewellery']);
      console.log('Found', jewelleryArr.length, 'items in jewellery.js');
      
      for (const p of jewelleryArr) {
        const doc = {
          name: p.name || p.title || 'Untitled Jewellery',
          price: Number(p.price) || Number((p.price || '').toString().replace(/[^0-9.]/g,'')) || 0,
          image: p.image || p.image_url || p.img || '',
          category: 'Jewellery',
          rating: p.rating || 0,
          review: p.review || '',
          description: p.description || p.discount || ''
        };
        const res = await Product.updateOne({ name: doc.name }, { $set: doc }, { upsert: true });
        if (res.upsertedId || res.modifiedCount || res.upsertedCount) totalUpserted++;
      }
    } catch (err) {
      console.warn('Error processing jewellery.js:', err.message);
    }

    // Load and process women's products from data.js
    try {
      const mixedArr = await loadArrayFromFile('data.js', ['Data', 'womenData', 'mix']);
      const womenItems = mixedArr.filter(looksLikeWomen);
      console.log('Found', womenItems.length, 'women items in data.js');
      
      for (const p of womenItems) {
        const doc = {
          name: p.name || p.title || p.prdname || 'Untitled Women Product',
          price: Number(p.price) || Number((p.price || '').toString().replace(/[^0-9.]/g,'')) || 0,
          image: p.image || p.image_url || p.img || '',
          category: 'Women',
          rating: p.rating || 0,
          review: p.review || '',
          description: p.description || p.discount || ''
        };
        const res = await Product.updateOne({ name: doc.name }, { $set: doc }, { upsert: true });
        if (res.upsertedId || res.modifiedCount || res.upsertedCount) totalUpserted++;
      }
    } catch (err) {
      console.warn('Error processing data.js:', err.message);
    }

    console.log(`✅ Seeding complete. Total products upserted/updated: ${totalUpserted}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seed();