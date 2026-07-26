const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { isFallbackMode } = require('../config/db');
const {
  findProduct,
  updateProduct: updateFallbackProduct,
  createStockMovement,
  listStockHistory,
} = require('../fallbackStore');

const getStatus = (quantity, minimumStock) => {
  if (quantity <= 0) return 'Out of Stock';
  if (quantity <= minimumStock) return 'Low Stock';
  return 'In Stock';
};

exports.stockIn = async (req, res, next) => {
  try {
    const { productId, quantity, note } = req.body;

    if (!productId || !quantity) {
      return res.status(400).json({ message: 'Product ID and quantity are required' });
    }

    const useFallback = isFallbackMode();
    const product = useFallback
      ? await findProduct({ _id: productId, createdBy: req.user._id })
      : await Product.findOne({ _id: productId, createdBy: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updatedQuantity = Number(product.quantity) + Number(quantity);
    const updatedProduct = {
      ...product,
      quantity: updatedQuantity,
      status: getStatus(updatedQuantity, product.minimumStock || 0),
    };

    if (useFallback) {
      await updateFallbackProduct(product, updatedProduct);
      await createStockMovement({
        productId: updatedProduct._id,
        userId: req.user._id,
        quantity: Number(quantity),
        action: 'Stock In',
        note,
      });
      return res.status(200).json(updatedProduct);
    }

    product.quantity = updatedQuantity;
    product.status = getStatus(product.quantity, product.minimumStock || 0);
    await product.save();

    await StockMovement.create({
      product: product._id,
      user: req.user._id,
      quantity: Number(quantity),
      action: 'Stock In',
      note,
    });

    return res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

exports.stockOut = async (req, res, next) => {
  try {
    const { productId, quantity, note } = req.body;

    if (!productId || !quantity) {
      return res.status(400).json({ message: 'Product ID and quantity are required' });
    }

    const useFallback = isFallbackMode();
    const product = useFallback
      ? await findProduct({ _id: productId, createdBy: req.user._id })
      : await Product.findOne({ _id: productId, createdBy: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const requestedQty = Number(quantity);
    if (requestedQty > product.quantity) {
      return res.status(400).json({ message: 'Insufficient stock for this operation' });
    }

    const updatedQuantity = Number(product.quantity) - requestedQty;
    const updatedProduct = {
      ...product,
      quantity: updatedQuantity,
      status: getStatus(updatedQuantity, product.minimumStock || 0),
    };

    if (useFallback) {
      await updateFallbackProduct(product, updatedProduct);
      await createStockMovement({
        productId: updatedProduct._id,
        userId: req.user._id,
        quantity: requestedQty,
        action: 'Stock Out',
        note,
      });
      return res.status(200).json(updatedProduct);
    }

    product.quantity = updatedQuantity;
    product.status = getStatus(product.quantity, product.minimumStock || 0);
    await product.save();

    await StockMovement.create({
      product: product._id,
      user: req.user._id,
      quantity: requestedQty,
      action: 'Stock Out',
      note,
    });

    return res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

exports.updateQuantity = async (req, res, next) => {
  try {
    const { productId, quantity, note } = req.body;

    if (!productId || quantity === undefined) {
      return res.status(400).json({ message: 'Product ID and quantity are required' });
    }

    const useFallback = isFallbackMode();
    const product = useFallback
      ? await findProduct({ _id: productId, createdBy: req.user._id })
      : await Product.findOne({ _id: productId, createdBy: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (Number(quantity) < 0) {
      return res.status(400).json({ message: 'Quantity cannot be negative' });
    }

    const updatedProduct = {
      ...product,
      quantity: Number(quantity),
      status: getStatus(Number(quantity), product.minimumStock || 0),
    };

    if (useFallback) {
      await updateFallbackProduct(product, updatedProduct);
      await createStockMovement({
        productId: updatedProduct._id,
        userId: req.user._id,
        quantity: Number(quantity),
        action: 'Quantity Update',
        note,
      });
      return res.status(200).json(updatedProduct);
    }

    product.quantity = Number(quantity);
    product.status = getStatus(product.quantity, product.minimumStock || 0);
    await product.save();

    await StockMovement.create({
      product: product._id,
      user: req.user._id,
      quantity: Number(quantity),
      action: 'Quantity Update',
      note,
    });

    return res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

exports.getStockHistory = async (req, res, next) => {
  try {
    const { productId } = req.params;

    const useFallback = isFallbackMode();
    const product = useFallback
      ? await findProduct({ _id: productId, createdBy: req.user._id })
      : await Product.findOne({ _id: productId, createdBy: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const history = useFallback
      ? await listStockHistory(product._id)
      : await StockMovement.find({ product: product._id })
          .populate('user', 'name email')
          .sort({ createdAt: -1 });

    return res.status(200).json(history);
  } catch (error) {
    next(error);
  }
};
