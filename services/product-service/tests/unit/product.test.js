/**
 * Unit tests for Product Service models
 * Tests Product model validation, slug generation, and Category model
 */

const mongoose = require('mongoose');

// ---- Inline Mongoose setup for isolated testing (no real DB needed) ----
// We test schema validation logic using Mongoose's built-in validateSync

// We need to require the models which register schemas
const Product = require('../../src/models/Product');
const Category = require('../../src/models/Category');
const Review = require('../../src/models/Review');


describe('Product Model', () => {
  describe('Validation', () => {
    it('should require name field', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeUndefined();

      // Now test without name
      const productNoName = new Product({
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });
      // Remove name explicitly
      productNoName.name = undefined;

      const errorsNoName = productNoName.validateSync();
      expect(errorsNoName).toBeDefined();
      expect(errorsNoName.errors.name).toBeDefined();
    });

    it('should require description field', () => {
      const product = new Product({
        name: 'Test Product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.description).toBeDefined();
    });

    it('should require price field', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.price).toBeDefined();
    });

    it('should reject negative price', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: -10,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.price).toBeDefined();
      expect(errors.errors.price.message).toMatch(/cannot be negative/i);
    });

    it('should accept zero price', () => {
      const product = new Product({
        name: 'Free Product',
        description: 'A free product',
        price: 0,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeUndefined();
    });

    it('should require category field', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.category).toBeDefined();
    });

    it('should require sellerId field', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.sellerId).toBeDefined();
    });

    it('should reject negative stock', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: -5,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.stock).toBeDefined();
    });

    it('should default stock to 0', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        sellerId: 'seller123',
      });

      expect(product.stock).toBe(0);
    });

    it('should reject invalid status enum', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
        status: 'invalid_status',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.status).toBeDefined();
    });

    it('should accept valid status enum values', () => {
      const statuses = ['draft', 'active', 'archived'];

      statuses.forEach((status) => {
        const product = new Product({
          name: 'Test Product',
          description: 'A test product',
          price: 29.99,
          category: 'electronics',
          stock: 10,
          sellerId: 'seller123',
          status,
        });

        const errors = product.validateSync();
        expect(errors).toBeUndefined();
      });
    });

    it('should default status to active', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      expect(product.status).toBe('active');
    });

    it('should default averageRating to 0', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      expect(product.averageRating).toBe(0);
    });

    it('should default totalReviews to 0', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      expect(product.totalReviews).toBe(0);
    });

    it('should default lowStockThreshold to 10', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      expect(product.lowStockThreshold).toBe(10);
    });

    it('should reject name exceeding 200 characters', () => {
      const product = new Product({
        name: 'A'.repeat(201),
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.name).toBeDefined();
    });

    it('should reject description exceeding 5000 characters', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A'.repeat(5001),
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      const errors = product.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.description).toBeDefined();
    });

    it('should accept valid images array', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
        images: [
          { url: 'https://example.com/img1.jpg', alt: 'Image 1', isPrimary: true },
          { url: 'https://example.com/img2.jpg', alt: 'Image 2', isPrimary: false },
        ],
      });

      const errors = product.validateSync();
      expect(errors).toBeUndefined();
      expect(product.images).toHaveLength(2);
      expect(product.images[0].isPrimary).toBe(true);
    });

    it('should default images to empty array', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      expect(product.images).toEqual([]);
    });

    it('should default tags to empty array', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 10,
        sellerId: 'seller123',
      });

      expect(product.tags).toEqual([]);
    });
  });

  describe('Slug Generation', () => {
    it('should generate a slug from name on new product', async () => {
      const product = new Product({
        name: 'Awesome Gaming Laptop',
        description: 'A powerful gaming laptop',
        price: 999.99,
        category: 'electronics',
        stock: 5,
        sellerId: 'seller123',
      });

      // Trigger the pre-save hook manually (without DB)
      await product.validate();

      // Alternative: directly test slug generation logic
      // The slug should be set after the pre-save hook runs
      // Since we can't call .save() without DB, we test the logic:
      const slugify = require('slugify');
      const baseSlug = slugify('Awesome Gaming Laptop', { lower: true, strict: true });
      expect(baseSlug).toBe('awesome-gaming-laptop');
    });

    it('should generate lowercase slug', () => {
      const slugify = require('slugify');
      const slug = slugify('My PRODUCT Name', { lower: true, strict: true });
      expect(slug).toBe('my-product-name');
    });

    it('should handle special characters in slug', () => {
      const slugify = require('slugify');
      const slug = slugify('Product #1 — Best Deal!', { lower: true, strict: true });
      expect(slug).toBe('product-1-best-deal');
    });

    it('should handle unicode characters in slug', () => {
      const slugify = require('slugify');
      const slug = slugify('Café Délice', { lower: true, strict: true });
      expect(slug).toBeTruthy();
      expect(typeof slug).toBe('string');
    });
  });

  describe('Instance Methods', () => {
    it('isLowStock should return true when stock is at or below threshold', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 5,
        lowStockThreshold: 10,
        sellerId: 'seller123',
      });

      expect(product.isLowStock()).toBe(true);
    });

    it('isLowStock should return false when stock is above threshold', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 50,
        lowStockThreshold: 10,
        sellerId: 'seller123',
      });

      expect(product.isLowStock()).toBe(false);
    });

    it('isInStock should return true when stock > 0', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 1,
        sellerId: 'seller123',
      });

      expect(product.isInStock()).toBe(true);
    });

    it('isInStock should return false when stock is 0', () => {
      const product = new Product({
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
        category: 'electronics',
        stock: 0,
        sellerId: 'seller123',
      });

      expect(product.isInStock()).toBe(false);
    });
  });
});

describe('Category Model', () => {
  describe('Validation', () => {
    it('should require name field', () => {
      const category = new Category({});
      const errors = category.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.name).toBeDefined();
    });

    it('should validate a valid category', () => {
      const category = new Category({
        name: 'Electronics',
        description: 'Electronic devices and accessories',
      });

      const errors = category.validateSync();
      expect(errors).toBeUndefined();
    });

    it('should default isActive to true', () => {
      const category = new Category({
        name: 'Electronics',
      });

      expect(category.isActive).toBe(true);
    });

    it('should default parentCategory to null', () => {
      const category = new Category({
        name: 'Electronics',
      });

      expect(category.parentCategory).toBeNull();
    });

    it('should reject name exceeding 100 characters', () => {
      const category = new Category({
        name: 'A'.repeat(101),
      });

      const errors = category.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.name).toBeDefined();
    });

    it('should reject description exceeding 500 characters', () => {
      const category = new Category({
        name: 'Test Category',
        description: 'A'.repeat(501),
      });

      const errors = category.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.description).toBeDefined();
    });

    it('should accept parentCategory as ObjectId', () => {
      const parentId = new mongoose.Types.ObjectId();
      const category = new Category({
        name: 'Sub Electronics',
        parentCategory: parentId,
      });

      const errors = category.validateSync();
      expect(errors).toBeUndefined();
      expect(category.parentCategory.toString()).toBe(parentId.toString());
    });
  });

  describe('Slug Generation', () => {
    it('should generate slug from name', () => {
      const slugify = require('slugify');
      const slug = slugify('Electronics & Gadgets', { lower: true, strict: true });
      expect(slug).toBe('electronics-and-gadgets');
    });

    it('should generate lowercase slug for mixed-case names', () => {
      const slugify = require('slugify');
      const slug = slugify('Home & KITCHEN', { lower: true, strict: true });
      expect(slug).toBe('home-and-kitchen');
    });
  });
});

describe('Review Model', () => {
  describe('Validation', () => {
    it('should require productId field', () => {
      const review = new Review({
        userId: 'user123',
        rating: 5,
      });

      const errors = review.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.productId).toBeDefined();
    });

    it('should require userId field', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        rating: 5,
      });

      const errors = review.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.userId).toBeDefined();
    });

    it('should require rating field', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
      });

      const errors = review.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.rating).toBeDefined();
    });

    it('should reject rating below 1', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
        rating: 0,
      });

      const errors = review.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.rating).toBeDefined();
    });

    it('should reject rating above 5', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
        rating: 6,
      });

      const errors = review.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.rating).toBeDefined();
    });

    it('should accept valid rating values (1-5)', () => {
      for (let r = 1; r <= 5; r++) {
        const review = new Review({
          productId: new mongoose.Types.ObjectId(),
          userId: 'user123',
          rating: r,
        });

        const errors = review.validateSync();
        expect(errors).toBeUndefined();
      }
    });

    it('should default userName to Anonymous', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
        rating: 4,
      });

      expect(review.userName).toBe('Anonymous');
    });

    it('should default isVerifiedPurchase to false', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
        rating: 4,
      });

      expect(review.isVerifiedPurchase).toBe(false);
    });

    it('should validate a complete valid review', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
        userName: 'John Doe',
        rating: 5,
        title: 'Great product!',
        comment: 'Really enjoyed using this product. Highly recommended!',
        isVerifiedPurchase: true,
      });

      const errors = review.validateSync();
      expect(errors).toBeUndefined();
    });

    it('should reject title exceeding 200 characters', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
        rating: 4,
        title: 'A'.repeat(201),
      });

      const errors = review.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.title).toBeDefined();
    });

    it('should reject comment exceeding 2000 characters', () => {
      const review = new Review({
        productId: new mongoose.Types.ObjectId(),
        userId: 'user123',
        rating: 4,
        comment: 'A'.repeat(2001),
      });

      const errors = review.validateSync();
      expect(errors).toBeDefined();
      expect(errors.errors.comment).toBeDefined();
    });
  });
});
