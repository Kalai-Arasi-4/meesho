const connectDB = require('./config/db');
const Product = require('./models/Product');

async function checkProducts() {
    try {
        process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/meeshoDB';
        await connectDB();
        console.log('✅ MongoDB Connected Successfully');

        // Get counts by category
        const categories = await Product.aggregate([
            { $group: { _id: "$category", count: { $sum: 1 } } }
        ]);
        console.log('\nProduct counts by category:');
        console.table(categories.map(c => ({ Category: c._id, Count: c.count })));

        // Sample products from each category
        for (const {_id: category} of categories) {
            console.log(`\nSample products from ${category} category:`);
            const samples = await Product.find({ category }).limit(2).lean();
            samples.forEach(product => {
                console.log('\n' + '-'.repeat(40));
                console.log(`Name: ${product.name}`);
                console.log(`Price: ₹${product.price}`);
                console.log(`Rating: ${product.rating}`);
                console.log(`Image: ${product.image}`);
                if (product.review) console.log(`Review: ${product.review}`);
                if (product.description) console.log(`Description: ${product.description}`);
            });
        }

        process.exit(0);
    } catch (err) {
        console.error('Error checking products:', err);
        process.exit(1);
    }
}

checkProducts();