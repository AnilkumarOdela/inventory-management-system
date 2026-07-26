const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    action: {
      type: String,
      enum: ['Stock In', 'Stock Out', 'Quantity Update'],
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
    },
  },
  { timestamps: true }
);

stockMovementSchema.index({ product: 1, createdAt: -1 });
stockMovementSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
