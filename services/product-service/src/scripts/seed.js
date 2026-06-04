const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const Product = require('../models/Product');
const Category = require('../models/Category');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/shopverse_products';

const seed = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB.');

    // Load mock data from client
    const clientMockPath = path.resolve(__dirname, '../../../../client/src/data/mockProducts.js');
    console.log(`Reading mock data from: ${clientMockPath}`);
    let content = fs.readFileSync(clientMockPath, 'utf8');

    // Convert ES module export to CommonJS
    content = content.replace('export const mockCategories =', 'const mockCategories =');
    content = content.replace('export default mockProducts;', 'module.exports = { mockProducts, mockCategories };');

    const tempFilePath = path.join(__dirname, 'tempMock.js');
    fs.writeFileSync(tempFilePath, content, 'utf8');

    const { mockProducts, mockCategories } = require('./tempMock');

    // Clean up temp file
    try {
      fs.unlinkSync(tempFilePath);
    } catch (e) {
      console.warn('Failed to delete temp file:', e.message);
    }

    console.log(`Loaded ${mockProducts.length} products and ${mockCategories.length} categories.`);

    // Clear existing
    console.log('Clearing existing products and categories...');
    await Product.deleteMany({});
    await Category.deleteMany({});

    // Seed categories
    console.log('Seeding categories...');
    for (const cat of mockCategories) {
      await Category.create({
        name: cat.name,
        description: `${cat.name} products`,
        isActive: true
      });
    }
    console.log('Categories seeded.');

    // Seed products
    console.log('Seeding products...');
    const productsToInsert = mockProducts.map(p => {
      return {
        name: p.name,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice || null,
        category: p.category, // e.g. "Electronics", "Home Living"
        images: p.images.map(img => ({ url: img.url, alt: img.alt || p.name, isPrimary: true })),
        stock: p.stock,
        averageRating: p.averageRating,
        totalReviews: p.totalReviews,
        sellerId: '6570c9a2f2ef4c0018a00001', // Dummy seller ObjectId
        status: 'active'
      };
    });

    await Product.insertMany(productsToInsert);
    console.log('Products seeded successfully.');

    await mongoose.connection.close();
    console.log('Database connection closed. Seeding complete!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
};

seed();
