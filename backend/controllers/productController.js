const Product = require('../models/Product');
const { isFallbackMode } = require('../config/db');
const {
  findProduct,
  createProduct: createFallbackProduct,
  listProducts,
  countProducts,
  aggregateInventoryValue,
  distinctCategories,
  updateProduct: updateFallbackProduct,
  removeProduct,
} = require('../fallbackStore');
const { seedProductsForUser } = require('../utils/seeder');

const getStatus = (quantity, minimumStock) => {
  if (quantity <= 0) return 'Out of Stock';
  if (quantity <= minimumStock) return 'Low Stock';
  return 'In Stock';
};

exports.createProduct = async (req, res, next) => {
  try {
    const {
      productName,
      sku,
      category,
      description,
      purchasePrice,
      sellingPrice,
      quantity,
      minimumStock,
      supplier,
      barcode,
      image,
      thumbnail,
      brand,
      vehicleType,
      compatibleVehicles,
      discountPrice,
      rating,
      reviewsCount,
      specifications,
      warranty,
      weight,
      dimensions,
      countryOfOrigin,
      availability,
    } = req.body;

    if (!productName || !sku) {
      return res.status(400).json({ message: 'Product name and SKU are required' });
    }

    const useFallback = isFallbackMode();
    const existingProduct = useFallback
      ? await findProduct({ sku: sku.toUpperCase() })
      : await Product.findOne({ sku: sku.toUpperCase() });
    if (existingProduct) {
      return res.status(409).json({ message: 'SKU already exists' });
    }

    const productData = {
      productName,
      sku: sku.toUpperCase(),
      category,
      description,
      purchasePrice: Number(purchasePrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      quantity: Number(quantity) || 0,
      minimumStock: Number(minimumStock) || 0,
      supplier,
      barcode,
      image,
      thumbnail: thumbnail || image || '',
      brand: brand || '',
      vehicleType: vehicleType || '',
      compatibleVehicles: compatibleVehicles || '',
      discountPrice: Number(discountPrice) || 0,
      rating: Number(rating) || 4.5,
      reviewsCount: Number(reviewsCount) || 0,
      specifications: specifications || '',
      warranty: warranty || '',
      weight: weight || '',
      dimensions: dimensions || '',
      countryOfOrigin: countryOfOrigin || 'Germany',
      availability: availability || 'In Stock',
      status: getStatus(Number(quantity) || 0, Number(minimumStock) || 0),
      createdBy: req.user._id,
    };

    const product = useFallback
      ? await createFallbackProduct(productData)
      : await Product.create(productData);

    return res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

exports.getProducts = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const useFallback = isFallbackMode();

    // Check and seed if database is empty for user
    const productCount = useFallback
      ? await countProducts({ createdBy: userId })
      : await Product.countDocuments({ createdBy: userId });

    if (productCount === 0) {
      await seedProductsForUser(userId, useFallback);
    }

    const {
      search = '',
      category = '',
      status = '',
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      order = 'desc',
      page = 1,
      limit = 10,
    } = req.query;

    const query = { createdBy: userId };

    if (search) {
      const regex = new RegExp(search, 'i');
      query.$or = [
        { productName: regex },
        { sku: regex },
        { category: regex },
        { brand: regex },
        { compatibleVehicles: regex },
        { supplier: regex },
      ];
    }

    if (category) {
      query.category = new RegExp(category, 'i');
    }

    if (status) {
      query.status = status;
    }

    if (minPrice || maxPrice) {
      query.sellingPrice = {};
      if (minPrice) query.sellingPrice.$gte = Number(minPrice);
      if (maxPrice) query.sellingPrice.$lte = Number(maxPrice);
    }

    const sortOptions = {};
    sortOptions[sortBy] = order === 'asc' ? 1 : -1;

    const skip = (Number(page) - 1) * Number(limit);

    if (useFallback) {
      const result = await listProducts({
        userId: req.user._id,
        search,
        category,
        status,
        minPrice,
        maxPrice,
        sortBy,
        order,
        page,
        limit,
      });

      return res.status(200).json({
        products: result.products,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          pages: result.pages,
        },
      });
    }

    const [products, total] = await Promise.all([
      Product.find(query).sort(sortOptions).skip(skip).limit(Number(limit)),
      Product.countDocuments(query),
    ]);

    return res.status(200).json({
      products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const useFallback = isFallbackMode();

    // Check and seed if database is empty for user
    const productCount = useFallback
      ? await countProducts({ createdBy: userId })
      : await Product.countDocuments({ createdBy: userId });

    if (productCount === 0) {
      await seedProductsForUser(userId, useFallback);
    }

    const [totalProducts, lowStockCount, outOfStockCount, inventoryValue, categories] = useFallback
      ? await Promise.all([
          countProducts({ createdBy: userId }),
          countProducts({ createdBy: userId, status: 'Low Stock' }),
          countProducts({ createdBy: userId, status: 'Out of Stock' }),
          aggregateInventoryValue(userId),
          distinctCategories(userId),
        ])
      : await Promise.all([
          Product.countDocuments({ createdBy: userId }),
          Product.countDocuments({ createdBy: userId, status: 'Low Stock' }),
          Product.countDocuments({ createdBy: userId, status: 'Out of Stock' }),
          Product.aggregate([
            { $match: { createdBy: userId } },
            { $group: { _id: null, total: { $sum: { $multiply: ['$quantity', '$sellingPrice'] } } } },
          ]),
          Product.distinct('category', { createdBy: userId }),
        ]);

    return res.status(200).json({
      totalProducts,
      totalCategories: categories.length,
      totalInventoryValue: useFallback ? inventoryValue : (inventoryValue[0]?.total || 0),
      lowStockCount,
      outOfStockCount,
    });
  } catch (error) {
    next(error);
  }
};

exports.getProductById = async (req, res, next) => {
  try {
    const useFallback = isFallbackMode();
    const product = useFallback
      ? await findProduct({ _id: req.params.id, createdBy: req.user._id })
      : await Product.findOne({ _id: req.params.id, createdBy: req.user._id });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const useFallback = isFallbackMode();
    const product = useFallback
      ? await findProduct({ _id: req.params.id, createdBy: req.user._id })
      : await Product.findOne({ _id: req.params.id, createdBy: req.user._id });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updateData = {};
    const allowedFields = [
      'productName',
      'sku',
      'category',
      'description',
      'purchasePrice',
      'sellingPrice',
      'quantity',
      'minimumStock',
      'supplier',
      'barcode',
      'image',
      'thumbnail',
      'brand',
      'vehicleType',
      'compatibleVehicles',
      'discountPrice',
      'rating',
      'reviewsCount',
      'specifications',
      'warranty',
      'weight',
      'dimensions',
      'countryOfOrigin',
      'availability',
      'status',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    if (useFallback) {
      const updatedProduct = await updateFallbackProduct(product, updateData);
      return res.status(200).json(updatedProduct);
    }

    Object.entries(updateData).forEach(([field, value]) => {
      product[field] = value;
    });

    if (product.sku) {
      product.sku = product.sku.toUpperCase();
    }

    if (product.quantity !== undefined || product.minimumStock !== undefined) {
      product.status = getStatus(product.quantity || 0, product.minimumStock || 0);
    }

    const updatedProduct = await product.save();
    return res.status(200).json(updatedProduct);
  } catch (error) {
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const useFallback = isFallbackMode();
    const product = useFallback
      ? await findProduct({ _id: req.params.id, createdBy: req.user._id })
      : await Product.findOne({ _id: req.params.id, createdBy: req.user._id });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (useFallback) {
      await removeProduct(product);
      return res.status(200).json({ message: 'Product deleted successfully' });
    }

    await product.remove();
    return res.status(200).json({ message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};
