const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { auth, adminOnly } = require('../middleware/auth');

// Seed default products if empty
const seedProductsIfEmpty = async () => {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany([
      {
        name: 'Wireless Noise-Canceling Headphones',
        description: 'High-fidelity audio with active noise cancellation and 30-hour battery life.',
        price: 199.99,
        category: 'Electronics',
        stock: 25,
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80',
        rating: 4.8
      },
      {
        name: 'Ergonomic Mechanical Keyboard',
        description: 'RGB mechanical keyboard with tactile switches and wrist support for maximum comfort.',
        price: 119.99,
        category: 'Electronics',
        stock: 15,
        imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&q=80',
        rating: 4.7
      },
      {
        name: 'Smart Fitness Watch',
        description: 'Track steps, heart rate, sleep quality, and GPS workouts with 7-day battery life.',
        price: 149.50,
        category: 'Wearables',
        stock: 20,
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80',
        rating: 4.6
      },
      {
        name: 'Minimalist Leather Backpack',
        description: 'Durable full-grain leather backpack with padded laptop sleeve for up to 15-inch laptops.',
        price: 89.99,
        category: 'Fashion',
        stock: 30,
        imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80',
        rating: 4.9
      },
      {
        name: 'Stainless Steel Water Bottle',
        description: 'Insulated 32oz water bottle keeps beverages cold for 24 hours or hot for 12 hours.',
        price: 24.99,
        category: 'Lifestyle',
        stock: 50,
        imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=500&q=80',
        rating: 4.5
      }
    ]);
  }
};

// GET all products with filtering, searching, and sorting
router.get('/', async (req, res) => {
  try {
    await seedProductsIfEmpty();
    const { search, category, sort, minPrice, maxPrice } = req.query;

    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    let sortOptions = {};
    if (sort === 'price-asc') sortOptions.price = 1;
    else if (sort === 'price-desc') sortOptions.price = -1;
    else if (sort === 'rating') sortOptions.rating = -1;
    else sortOptions.createdAt = -1;

    const products = await Product.find(query).sort(sortOptions);
    const categories = await Product.distinct('category');

    res.json({ products, categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single product by ID
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create Product (Admin Only)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { name, description, price, category, stock, imageUrl, rating } = req.body;
    if (!name || !description || price === undefined || !category || !imageUrl) {
      return res.status(400).json({ error: 'Missing required product fields.' });
    }

    const product = new Product({
      name,
      description,
      price: Number(price),
      category,
      stock: Number(stock || 10),
      imageUrl,
      rating: Number(rating || 4.5)
    });

    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Update Product (Admin Only)
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Product (Admin Only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
