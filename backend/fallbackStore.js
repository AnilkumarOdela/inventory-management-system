const crypto = require('crypto');

const users = [];
const products = [];
const stockMovements = [];

const newId = () => crypto.randomBytes(12).toString('hex');

const getStatus = (quantity, minimumStock) => {
  if (quantity <= 0) return 'Out of Stock';
  if (quantity <= minimumStock) return 'Low Stock';
  return 'In Stock';
};

const safeNumber = (value) => {
  if (value === undefined || value === null || value === '') return 0;
  return Number(value);
};

const normalizeEmail = (email) => String(email).trim().toLowerCase();

const createUser = async ({ name, email, password }) => {
  const existingUser = users.find((user) => user.email === normalizeEmail(email));
  if (existingUser) {
    throw new Error('Email already exists');
  }

  const user = {
    _id: newId(),
    name,
    email: normalizeEmail(email),
    password,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  users.push(user);
  return user;
};

const findUserByEmail = async (email) => {
  return users.find((user) => user.email === normalizeEmail(email));
};

const findUserById = async (id) => {
  return users.find((user) => user._id === id);
};

const createProduct = async (productData) => {
  const product = {
    _id: newId(),
    productName: productData.productName,
    sku: String(productData.sku || '').toUpperCase(),
    category: productData.category || '',
    description: productData.description || '',
    purchasePrice: safeNumber(productData.purchasePrice),
    sellingPrice: safeNumber(productData.sellingPrice),
    quantity: safeNumber(productData.quantity),
    minimumStock: safeNumber(productData.minimumStock),
    supplier: productData.supplier || '',
    barcode: productData.barcode || '',
    image: productData.image || '',
    thumbnail: productData.thumbnail || productData.image || '',
    brand: productData.brand || '',
    vehicleType: productData.vehicleType || '',
    compatibleVehicles: productData.compatibleVehicles || '',
    discountPrice: safeNumber(productData.discountPrice),
    rating: safeNumber(productData.rating) || 4.5,
    reviewsCount: safeNumber(productData.reviewsCount) || 0,
    specifications: productData.specifications || '',
    warranty: productData.warranty || '',
    weight: productData.weight || '',
    dimensions: productData.dimensions || '',
    countryOfOrigin: productData.countryOfOrigin || 'Germany',
    availability: productData.availability || 'In Stock',
    status: getStatus(safeNumber(productData.quantity), safeNumber(productData.minimumStock)),
    createdBy: productData.createdBy,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  products.push(product);
  return product;
};

const findProduct = async (query) => {
  return products.find((product) => {
    return Object.entries(query).every(([key, value]) => product[key] === value);
  });
};

const listProducts = async ({ userId, search, category, status, minPrice, maxPrice, sortBy = 'createdAt', order = 'desc', page = 1, limit = 10 }) => {
  let filtered = products.filter((product) => product.createdBy === userId);

  if (search) {
    const safeSearch = String(search).trim().toLowerCase();
    filtered = filtered.filter((product) => {
      return [
        product.productName,
        product.sku,
        product.category,
        product.brand,
        product.supplier,
        product.compatibleVehicles
      ].some((value) =>
        String(value || '').toLowerCase().includes(safeSearch),
      );
    });
  }

  if (category) {
    const safeCategory = String(category).trim().toLowerCase();
    filtered = filtered.filter((product) => String(product.category || '').toLowerCase().includes(safeCategory));
  }

  if (status) {
    filtered = filtered.filter((product) => product.status === status);
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filtered = filtered.filter((product) => {
      const price = safeNumber(product.sellingPrice);
      if (minPrice !== undefined && price < Number(minPrice)) return false;
      if (maxPrice !== undefined && price > Number(maxPrice)) return false;
      return true;
    });
  }

  const sortOrder = order === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    const aValue = a[sortBy];
    const bValue = b[sortBy];

    if (aValue === bValue) return 0;
    if (aValue === undefined || aValue === null) return 1;
    if (bValue === undefined || bValue === null) return -1;

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortOrder * aValue.localeCompare(bValue);
    }

    return sortOrder * (aValue - bValue);
  });

  const total = filtered.length;
  const offset = (Number(page) - 1) * Number(limit);
  const paged = filtered.slice(offset, offset + Number(limit));

  return {
    products: paged,
    total,
    page: Number(page),
    limit: Number(limit),
    pages: Math.ceil(total / Number(limit)),
  };
};

const countProducts = async (query) => {
  return products.filter((product) => {
    return Object.entries(query).every(([key, value]) => product[key] === value);
  }).length;
};

const aggregateInventoryValue = async (userId) => {
  return products
    .filter((product) => product.createdBy === userId)
    .reduce((sum, product) => sum + safeNumber(product.quantity) * safeNumber(product.sellingPrice), 0);
};

const distinctCategories = async (userId) => {
  const categories = new Set();
  products.filter((product) => product.createdBy === userId).forEach((product) => {
    if (product.category) categories.add(product.category);
  });
  return Array.from(categories);
};

const updateProduct = async (product, updateData) => {
  Object.entries(updateData).forEach(([key, value]) => {
    if (value !== undefined) {
      product[key] = key === 'sku' ? String(value).toUpperCase() : value;
    }
  });

  if (updateData.quantity !== undefined || updateData.minimumStock !== undefined) {
    product.status = getStatus(safeNumber(product.quantity), safeNumber(product.minimumStock));
  }

  product.updatedAt = new Date();
  return product;
};

const removeProduct = async (product) => {
  const index = products.findIndex((item) => item._id === product._id);
  if (index !== -1) {
    products.splice(index, 1);
  }
};

const createStockMovement = async ({ productId, userId, quantity, action, note }) => {
  const movement = {
    _id: newId(),
    product: productId,
    user: userId,
    quantity: safeNumber(quantity),
    action,
    note: note || '',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  stockMovements.push(movement);
  return movement;
};

const listStockHistory = async (productId) => {
  const history = stockMovements
    .filter((movement) => movement.product === productId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return history.map((movement) => ({
    ...movement,
    user: (() => {
      const user = users.find((item) => item._id === movement.user);
      return user ? { id: user._id, name: user.name, email: user.email } : null;
    })(),
  }));
};

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  createProduct,
  findProduct,
  listProducts,
  countProducts,
  aggregateInventoryValue,
  distinctCategories,
  updateProduct,
  removeProduct,
  createStockMovement,
  listStockHistory,
  getStatus,
};
