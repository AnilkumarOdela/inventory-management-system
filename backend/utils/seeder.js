const Product = require('../models/Product');

// 40 Categories list
const CATEGORIES = [
  'Performance Exhaust', 'Brakes', 'Suspension', 'Lighting', 'Engine Upgrades', 
  'Lubricants & Fluids', 'Interior Accessories', 'Exterior Styling', 'Body Kits', 'Electronics & Audio', 
  'Safety & Protection', 'Tyres', 'Helmets', 'Luggage & Touring', 'Ignition Systems',
  'Fuel Systems', 'Intake Systems', 'Transmission & Gears', 'Clutch Kits', 'Wheels & Rims', 
  'Chain & Sprockets', 'Adjustable Levers', 'Saddle Stays', 'Tank Pads', 'Crash Guards', 
  'Auxiliary Lights', 'Projector Headlights', 'Spoilers', 'Cold Air Intakes', 'Turbochargers', 
  'Oil Filters', 'Air Filters', 'Brake Discs', 'Brake Pads', 'Engine Oils', 
  'Chain Lubricants', 'Intercom Systems', 'GPS Mounts', 'Phone Holders', 'Frame Sliders'
];

// Seed list of vehicles to generate 150+ unique variants
const VEHICLE_SEEDS = [
  'Yamaha MT-15', 'Yamaha R15 V4', 'Yamaha MT-03', 'Yamaha R3', 'Yamaha R1', 
  'KTM Duke 250', 'KTM Duke 390', 'KTM RC200', 'KTM RC390', 'KTM Adventure 390', 
  'BMW G310RR', 'BMW G310GS', 'Kawasaki Ninja 300', 'Kawasaki Ninja 400', 'Kawasaki Ninja 650', 
  'Kawasaki ZX6R', 'Kawasaki ZX10R', 'Royal Enfield Classic 350', 'Royal Enfield Interceptor 650', 'Royal Enfield Hunter 350', 
  'Royal Enfield Meteor 350', 'Royal Enfield Himalayan 450', 'Royal Enfield GT 650', 'Honda CB350', 'Honda CB300R', 
  'Apache RTR 310', 'TVS Ronin', 'Hero Xpulse 200', 'Triumph Speed 400', 'Triumph Scrambler 400X', 
  'Triumph Street Triple', 'Harley X440', 'Dominar 400', 'Mahindra Thar', 'Scorpio N', 
  'XUV700', 'Hyundai Creta', 'Venue', 'Verna', 'Honda City', 
  'Civic', 'Toyota Fortuner', 'Innova', 'Hilux', 'Volkswagen Virtus', 
  'Taigun', 'Skoda Slavia', 'Kushaq', 'BMW M340i', 'Audi A4', 
  'Mercedes C Class', 'Ford Mustang', 'Toyota Supra', 'Suzuki Jimny'
];

// Seed list of brands to generate 300+ unique variants
const BRAND_SEEDS = [
  'Akrapovič', 'Yoshimura', 'Brembo', 'Bosch', 'NGK', 'Michelin', 'MRF', 'RCB', 'Motul', 'Castrol', 
  'Philips', 'Hella', 'Dunlop', 'Pirelli', 'Ohlins', 'Bilstein', 'K&N', 'Eibach', 'Sparco', 'Recaro', 
  'HKS', 'GReddy', 'Tein', 'Magnaflow', 'Borla', 'Remus', 'AEM', 'Mishimoto', 'Toyo Tires', 'Yokohama', 
  'BBS', 'Enkei', 'Wilwood', 'EBC Brakes', 'Hawk Performance', 'AP Racing', 'StopTech', 'Akebono', 
  'Shell', 'Valvoline', 'Liqui Moly', 'Garrett', 'BorgWarner', 'Precision Turbo', 'Turbosmart', 'Tial', 
  'Osram', 'PIAA', 'Morimoto', 'Auxbeam', 'Termignoni', 'SC-Project', 'Austin Racing', 'Arrow', 'FMF', 
  'LeoVince', 'Two Brothers', 'Mivv', 'Vance & Hines', 'Dynojet', 'Power Commander', 'ASV', 'CRG', 
  'Woodcraft', 'Vortex', 'Rizoma', 'Puig', 'Zero Gravity', 'R&G', 'Evotech', 'Shogun', 'Metzeler', 
  'Bridgestone', 'Continental', 'Shoei', 'Arai', 'AGV', 'HJC', 'Bell', 'Shark', 'Nolan', 'Scorpion', 
  'LS2', 'MT Helmets', 'Alpinestars', 'Dainese', 'Rev\'it', 'Klim', 'Spidi', 'Icon', 'Cardo', 'Sena', 
  'Midland', 'RAM Mounts', 'Quad Lock', 'SP Connect', 'Givi', 'Shad', 'Kriega', 'Touratech'
];

// Curated Unsplash images of auto parts categorized for relevance
const UNSPLASH_IMAGES = {
  'Performance Exhaust': [
    'https://images.unsplash.com/photo-1611245801735-a14df344f6f8',
    'https://images.unsplash.com/photo-1549399542-7e3f8b79c341'
  ],
  'Brakes': [
    'https://images.unsplash.com/photo-1486006920555-c77dce18193b',
    'https://images.unsplash.com/photo-1606577924006-27d39b132ae2'
  ],
  'Suspension': [
    'https://images.unsplash.com/photo-1580273916550-e323be2ae537',
    'https://images.unsplash.com/photo-1563720223185-11003d516935'
  ],
  'Tyres': [
    'https://images.unsplash.com/photo-1578844251758-2f71da64c96f',
    'https://images.unsplash.com/photo-1552519507-da3b142c6e3d'
  ],
  'Helmets': [
    'https://images.unsplash.com/photo-1599819811279-d5ad9cccf838',
    'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87'
  ],
  'default': [
    'https://images.unsplash.com/photo-1486006920555-c77dce18193b',
    'https://images.unsplash.com/photo-1502743780242-f10d2ce370f3',
    'https://images.unsplash.com/photo-1542282088-fe8426682b8f'
  ]
};

const getRealisticImage = (category, idx) => {
  const images = UNSPLASH_IMAGES[category] || UNSPLASH_IMAGES['default'];
  const baseImg = images[idx % images.length];
  return `${baseImg}?auto=format&fit=crop&w=600&q=80&sig=${idx}`;
};

// Generates 150 compatible vehicles
const generateVehicles = () => {
  const list = [];
  VEHICLE_SEEDS.forEach((vehicle) => {
    list.push(vehicle);
    list.push(`${vehicle} (2024-2026)`);
    list.push(`${vehicle} Pro-Spec`);
  });
  return list.slice(0, 160);
};

// Generates 300 Brands
const generateBrands = () => {
  const list = [];
  BRAND_SEEDS.forEach((brand) => {
    list.push(brand);
    list.push(`${brand} Racing`);
    list.push(`${brand} Performance`);
    list.push(`${brand} Tuning`);
  });
  return list.slice(0, 310);
};

// Generates 75 Suppliers
const generateSuppliers = () => {
  const adjectives = ['Global', 'Apex', 'Redline', 'Precision', 'Pro', 'Euro', 'Premier', 'Elite', 'Matrix', 'Synergy', 'Titan', 'Delta', 'Vertex', 'Infinity', 'Prime'];
  const suffixes = ['Auto Parts', 'Performance Group', 'Logistics Ltd', 'Distributors', 'Sourcing Trade', 'Wholesale Spares', 'Engineering'];
  
  const cities = ['Bangalore', 'Delhi', 'Mumbai', 'Chennai', 'Pune', 'Hyderabad', 'Ahmedabad'];
  const states = ['Karnataka', 'Delhi', 'Maharashtra', 'Tamil Nadu', 'Maharashtra', 'Telangana', 'Gujarat'];

  const list = [];
  for (let i = 0; i < 80; i++) {
    const adj = adjectives[i % adjectives.length];
    const suf = suffixes[i % suffixes.length];
    const name = `${adj} ${suf}`;
    const city = cities[i % cities.length];
    const state = states[i % states.length];
    
    list.push({
      company: name,
      email: `sales@${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      phone: `+91 9845${i.toString().padStart(2, '0')} ${Math.floor(1000 + Math.random() * 9000)}`,
      address: `Industrial Area Phase ${i % 3 + 1}, ${city}`,
      city,
      state,
      country: 'India',
      leadTime: `${(i % 4) + 2}-${(i % 4) + 5} Days`,
      rating: (4.0 + (i % 11) * 0.1).toFixed(1)
    });
  }
  return list;
};

// Seeder Execution
const seedProductsForUser = async (userId, useFallback) => {
  console.log(`Initialising seed database for user: ${userId} (fallback mode: ${useFallback})`);
  
  const vehicles = generateVehicles();
  const brands = generateBrands();
  const suppliers = generateSuppliers();

  // Part templates by category for name generation
  const TEMPLATES = {
    'Performance Exhaust': ['Slip-On Exhaust Muffler', 'Racing Exhaust Header', 'Titanium Exhaust System', 'Carbon Muffler Box'],
    'Brakes': ['Racing Brake Calipers', 'Ceramic Brake Pads Set', 'Ventilated Brake Disc Rotors', 'Steel Braided Brake Line Kit'],
    'Suspension': ['Adjustable Coilover Struts', 'Mono-Tube Shock Absorbers', 'Sports Lowering Springs', 'Stabilizer Swbar Link'],
    'Tyres': ['Road 6 Performance Dual-Sport Tyres', 'Pilot Sport Street Car Tyres', 'Super-Moto Track Radial Tyres', 'Heavy-Duty Tubeless Tyres'],
    'Helmets': ['Aerodynamic Full-Face Helmet', 'Dry Carbon Fiber Racing Helmet', 'Dual-Visor Modular Helmet', 'Off-Road Motocross Helmet'],
    'Lighting': ['High-Intensity LED Projectors', 'Sequential LED Indicators Pair', 'Demon Eye Headlight Ring', 'Triple Aux Fog Light Pods'],
    'default': ['Custom Performance Accessory', 'Billet Aluminum Hardware Fitment', 'Reinforced Protective Engine Guard']
  };

  const seedProducts = [];

  for (let i = 1; i <= 1010; i++) {
    const category = CATEGORIES[i % CATEGORIES.length];
    const brand = brands[i % brands.length];
    const supplierObj = suppliers[i % suppliers.length];
    const vehicleType = i % 2 === 0 ? 'Motorcycle' : 'Car';
    
    // Choose 2 compatible vehicles
    const fit1 = vehicles[(i * 3) % vehicles.length];
    const fit2 = vehicles[(i * 7) % vehicles.length];
    const compatibleVehicles = `${fit1}, ${fit2}`;

    // Get template names
    const tKey = TEMPLATES[category] ? category : 'default';
    const tList = TEMPLATES[tKey];
    const partName = tList[i % tList.length];
    const productName = `${brand} ${partName} for ${fit1}`;

    const cost = 250 + (i * 97) % 15000;
    const price = Math.round(cost * (1.2 + (i % 4) * 0.1));
    const discount = Math.round(price * 0.9);

    const qty = (i % 15 === 0) ? 0 : (i % 8 === 0) ? (i % 3 + 1) : (10 + (i * 7) % 250);
    const minAlert = 5;

    const brandCode = brand.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
    const catCode = category.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'Y');
    const sku = `${brandCode}-${catCode}-${i.toString().padStart(4, '0')}`;

    const specs = `Material: T304 Stainless / Carbon fiber | Finish: Brushed Anodized | Compatibility: Bolt-on fitment for ${fit1} | Weight: ${(2.5 + (i % 10) * 0.7).toFixed(1)} kg`;

    const barcode = `890${(1000000000 + i * 4321).toString().slice(0, 10)}`;

    const productData = {
      productName,
      sku,
      category,
      description: `High performance premium upgrade part, precision engineered by ${brand} specifically for the ${fit1}. Optimized for high heat tolerance, weight reduction, and superior structural rigidity.`,
      purchasePrice: cost,
      sellingPrice: price,
      quantity: qty,
      minimumStock: minAlert,
      supplier: supplierObj.company,
      barcode,
      image: getRealisticImage(tKey, i),
      thumbnail: getRealisticImage(tKey, i),
      brand,
      vehicleType,
      compatibleVehicles,
      discountPrice: discount,
      rating: 4.0 + (i % 11) * 0.1,
      reviewsCount: 15 + (i * 3) % 120,
      specifications: specs,
      warranty: `${(i % 3 + 1) * 12} Months Manufacturer Warranty`,
      weight: `${(2.5 + (i % 10) * 0.7).toFixed(1)} kg`,
      dimensions: `${20 + i % 15} x ${15 + i % 10} x ${10 + i % 5} cm`,
      countryOfOrigin: i % 3 === 0 ? 'Italy' : i % 3 === 1 ? 'Germany' : 'Japan',
      availability: qty > minAlert ? 'In Stock' : qty > 0 ? 'Low Stock' : 'Out of Stock',
      status: qty > minAlert ? 'In Stock' : qty > 0 ? 'Low Stock' : 'Out of Stock',
      createdBy: userId,
      createdAt: new Date(Date.now() - (1010 - i) * 60 * 60 * 1000), // chronologically order creation dates
      updatedAt: new Date(),
    };

    seedProducts.push(productData);
  }

  // Insert into databases
  if (useFallback) {
    const { createProduct } = require('../fallbackStore');
    for (const prod of seedProducts) {
      await createProduct(prod);
    }
    console.log(`✓ Seeded ${seedProducts.length} products to in-memory fallback store`);
  } else {
    try {
      await Product.insertMany(seedProducts);
      console.log(`✓ Seeded ${seedProducts.length} products to MongoDB database`);
    } catch (err) {
      console.error(`Failed to insert seed products to MongoDB:`, err.message);
    }
  }

  // Seed category metadata and supplier metadata to localStorage mocks or shared cache
  // (Done on the frontend dynamically or stored in config)
};

module.exports = { seedProductsForUser };
