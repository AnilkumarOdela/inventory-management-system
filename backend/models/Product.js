const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 100,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    purchasePrice: {
      type: Number,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      min: 0,
    },
    quantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    minimumStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    supplier: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    barcode: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    image: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['In Stock', 'Low Stock', 'Out of Stock'],
      default: 'In Stock',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ createdBy: 1, productName: 1 });
productSchema.index({ createdBy: 1, sku: 1 });
productSchema.index({ createdBy: 1, category: 1 });
productSchema.index({ createdBy: 1, status: 1 });
productSchema.index({ createdBy: 1, sellingPrice: 1 });
productSchema.index({ createdBy: 1, createdAt: -1 });

module.exports = mongoose.model('Product', productSchema);
