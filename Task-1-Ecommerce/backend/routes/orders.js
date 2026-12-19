const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { auth } = require('../middleware/auth');

// POST Checkout & Create Order with Atomic Stock Deduction & Safe Rollback Logic
router.post('/checkout', auth, async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;
  if (!shippingAddress || !shippingAddress.street || !shippingAddress.city || !shippingAddress.state || !shippingAddress.zipCode || !shippingAddress.country) {
    return res.status(400).json({ error: 'Please provide complete shipping address details.' });
  }

  const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  // Pre-validate availability
  for (const item of cart.items) {
    if (!item.product) {
      return res.status(400).json({ error: 'One or more products in your cart are no longer available.' });
    }
    if (item.quantity > item.product.stock) {
      return res.status(400).json({
        error: `Stock check failed for "${item.product.name}". Requested: ${item.quantity}, Available: ${item.product.stock}`
      });
    }
  }

  const deductedProducts = [];
  let savedOrderId = null;

  try {
    let totalAmount = 0;
    const orderItems = [];

    // Atomic Stock Deduction per product
    for (const item of cart.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        const err = new Error(`Invalid quantity for product "${item.product.name}".`);
        err.statusCode = 400;
        throw err;
      }

      // Find product and atomically deduct stock if sufficient stock remains
      const product = await Product.findOneAndUpdate(
        { _id: item.product._id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!product) {
        const err = new Error(`Insufficient stock for product "${item.product.name}" during checkout processing.`);
        err.statusCode = 409;
        throw err;
      }

      deductedProducts.push({ productId: product._id, quantityDeducted: item.quantity });

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity
      });
    }

    const order = new Order({
      user: req.user.id,
      items: orderItems,
      totalAmount: Number(totalAmount.toFixed(2)),
      shippingAddress,
      paymentMethod: paymentMethod || 'Simulated Credit Card',
      paymentStatus: 'Completed',
      status: 'Processing'
    });

    await order.save();
    savedOrderId = order._id;

    // Clear cart after successful order creation
    cart.items = [];
    cart.updatedAt = Date.now();
    await cart.save();

    res.status(201).json({
      message: 'Order placed successfully! Inventory updated.',
      order
    });
  } catch (err) {
    // If order was saved before cart clearing failed, remove the orphaned order before rolling back stock
    if (savedOrderId) {
      try {
        await Order.findByIdAndDelete(savedOrderId);
      } catch (deleteErr) {
        console.error(`Order cleanup error for ${savedOrderId}:`, deleteErr.message);
      }
    }

    // Safe Rollback Logic: Restore deducted stocks if checkout failed
    for (const item of deductedProducts) {
      try {
        await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantityDeducted } });
      } catch (rollbackErr) {
        console.error(`Rollback error for product ${item.productId}:`, rollbackErr.message);
      }
    }

    res.status(err.statusCode || 500).json({ error: err.message || 'Checkout failed due to server error.' });
  }
});

// GET My Orders
router.get('/my-orders', auth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Order by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized access to order details.' });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
