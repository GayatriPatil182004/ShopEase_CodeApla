
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// Create database folder if it does not exist
const dbFolder = __dirname;

if (!fs.existsSync(dbFolder)) {
  fs.mkdirSync(dbFolder, { recursive: true });
}

// Connect to SQLite database
const dbPath = process.env.DATABASE_PATH || path.join(dbFolder, "shopease.db");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    price REAL NOT NULL,
    image TEXT,
    category TEXT,
    stock INTEGER DEFAULT 10,
    original_price REAL DEFAULT 0,
    rating REAL DEFAULT 4.5,
    reviews INTEGER DEFAULT 0,
    badge TEXT
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    total REAL NOT NULL,
    payment_id TEXT,
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    product_id INTEGER,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// Safely add columns if an older database does not have them
const existingColumns = db.prepare("PRAGMA table_info(products)").all();
const columnNames = existingColumns.map(column => column.name);

const migrations = [
  ["original_price", "REAL DEFAULT 0"],
  ["rating", "REAL DEFAULT 4.5"],
  ["reviews", "INTEGER DEFAULT 0"],
  ["badge", "TEXT"]
];

for (const [column, definition] of migrations) {
  if (!columnNames.includes(column)) {
    db.exec(`ALTER TABLE products ADD COLUMN ${column} ${definition}`);
  }
}

// Product image helper
const image = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=80`;

// Main products
const products = [
  ["Wireless Headphones", "Premium wireless headphones with clear sound.", 1999, image("photo-1505740420928-5e560c06d30e"), "Electronics", 20, 2999, 4.6, 120, "Best Seller"],
  ["Smart Watch", "Smart watch with fitness tracking.", 2499, image("photo-1523275335684-37898b6baf30"), "Electronics", 15, 3499, 4.5, 95, "Popular"],
  ["Bluetooth Speaker", "Portable Bluetooth speaker.", 1499, image("photo-1608043152269-423dbba4e7e1"), "Electronics", 18, 2199, 4.4, 70, "Trending"],
  ["Laptop Backpack", "Durable backpack for everyday use.", 999, image("photo-1553062407-98eeb64c6a62"), "Accessories", 25, 1499, 4.3, 65, null],
  ["Running Shoes", "Comfortable running shoes.", 1799, image("photo-1542291026-7eec264c27ff"), "Fashion", 20, 2499, 4.5, 88, "Popular"],
  ["Men Casual T-Shirt", "Comfortable cotton casual T-shirt.", 499, image("photo-1521572163474-6864f9cf17ab"), "Fashion", 30, 799, 4.2, 55, null],
  ["Women Handbag", "Stylish handbag for everyday use.", 1299, image("photo-1584917865442-de89df76afd3"), "Fashion", 15, 1999, 4.6, 110, "Trending"],
  ["Sunglasses", "Modern UV-protection sunglasses.", 699, image("photo-1511499767150-a48a237f0083"), "Accessories", 25, 999, 4.1, 40, null],
  ["Coffee Maker", "Easy-to-use home coffee maker.", 2299, image("photo-1495474472287-4d71bcdd2085"), "Home", 12, 2999, 4.5, 75, null],
  ["Table Lamp", "Modern decorative table lamp.", 899, image("photo-1507473885765-e6ed057f782c"), "Home", 18, 1299, 4.3, 45, null],
  ["Yoga Mat", "Non-slip exercise and yoga mat.", 599, image("photo-1544367567-0f2fcb009e0b"), "Sports", 30, 899, 4.4, 80, "Popular"],
  ["Dumbbell Set", "Home workout dumbbell set.", 1499, image("photo-1583454110551-21f2fa2afe61"), "Sports", 12, 1999, 4.5, 60, null],
  ["Face Wash", "Gentle daily face cleanser.", 299, image("photo-1556228720-195a672e8a03"), "Beauty", 40, 399, 4.2, 35, null],
  ["Skin Care Kit", "Daily skincare essentials kit.", 999, image("photo-1608248543803-ba4f8c70ae0b"), "Beauty", 20, 1499, 4.6, 90, "Best Seller"],
  ["Travel Bottle", "Reusable water bottle for travel.", 399, image("photo-1602143407151-7111542de6e8"), "Accessories", 35, 599, 4.3, 50, null],
  ["Wall Clock", "Elegant modern wall clock.", 799, image("photo-1563861826100-9cb868fdbe1c"), "Home", 15, 1199, 4.1, 30, null],
  ["Desk Organizer", "Organize your study or office desk.", 449, image("photo-1499951360447-b19be8fe80f5"), "Home", 25, 699, 4.2, 25, null],
  ["Women's Sneakers", "Lightweight everyday sneakers.", 1599, image("photo-1543163521-1bf539c55dd2"), "Fashion", 20, 2299, 4.4, 48, null],
  ["Wireless Mouse", "Ergonomic wireless computer mouse.", 599, image("photo-1527814050087-3793815479db"), "Electronics", 25, 899, 4.3, 42, null],
  ["Phone Stand", "Adjustable mobile phone stand.", 249, image("photo-1601972599720-36938d4ecd31"), "Accessories", 40, 399, 4.1, 20, null]
];

// Lifestyle products
const lifestyleProducts = [
  ["Ceramic Coffee Mug", "Beautiful ceramic mug for coffee and tea.", 349, image("photo-1514228742587-6b1558fcca3d"), "Lifestyle", 25, 499, 4.5, 42, "Popular"],
  ["Insulated Water Bottle", "Reusable insulated bottle for daily use.", 599, image("photo-1602143407151-7111542de6e8"), "Lifestyle", 30, 899, 4.6, 65, null],
  ["Scented Candle", "Relaxing scented candle for your home.", 399, image("photo-1603006905003-be475563bc59"), "Lifestyle", 20, 599, 4.4, 35, "Trending"],
  ["Indoor Plant Pot", "Decorative planter for indoor plants.", 499, image("photo-1485955900006-10f4d324d411"), "Lifestyle", 18, 749, 4.3, 28, null],
  ["Minimalist Wallet", "Compact everyday wallet.", 499, image("photo-1627123424574-724758594e93"), "Lifestyle", 22, 799, 4.4, 40, null],
  ["Travel Organizer", "Organizer pouch for travel essentials.", 449, image("photo-1553062407-98eeb64c6a62"), "Lifestyle", 20, 699, 4.2, 30, null],
  ["Premium Bedsheet", "Soft and comfortable bedsheet set.", 1199, image("photo-1631049307264-da0ec9d70304"), "Lifestyle", 12, 1699, 4.5, 55, "Best Seller"],
  ["Decorative Cushion", "Stylish cushion for living room.", 399, image("photo-1584100936595-c0654b55a2e2"), "Lifestyle", 25, 599, 4.3, 25, null],
  ["Sling Bag", "Trendy sling bag for daily outings.", 799, image("photo-1548036328-c9fa89d128fa"), "Lifestyle", 15, 1199, 4.5, 45, null],
  ["Makeup Organizer", "Storage organizer for beauty products.", 599, image("photo-1522335789203-aabd1fc54bc9"), "Lifestyle", 18, 899, 4.2, 22, null],
  ["Desk Plant", "Small decorative plant for your desk.", 299, image("photo-1483794344563-d27a8d18014e"), "Lifestyle", 30, 449, 4.4, 33, null],
  ["Photo Frame", "Modern photo frame for home decoration.", 349, image("photo-1513519245088-0e12902e5a38"), "Lifestyle", 20, 549, 4.3, 27, null],
  ["Lunch Box", "Reusable lunch box for office and school.", 499, image("photo-1498837167922-ddd27525d352"), "Lifestyle", 25, 699, 4.4, 38, null],
  ["Sofa Throw Blanket", "Soft throw blanket for relaxing.", 899, image("photo-1600369671236-e74521d4b6ad"), "Lifestyle", 12, 1299, 4.5, 29, null],
  ["Room Freshener", "Fresh fragrance for your living space.", 249, image("photo-1608571423902-eed4a5ad8108"), "Lifestyle", 30, 399, 4.1, 20, null],
  ["Jewellery Box", "Elegant storage box for jewellery.", 699, image("photo-1617038260897-41a1f14a8ca0"), "Lifestyle", 15, 999, 4.5, 32, null],
  ["Reusable Shopping Bag", "Eco-friendly reusable shopping bag.", 199, image("photo-1544816155-12df9643f363"), "Lifestyle", 40, 299, 4.2, 18, null],
  ["Reading Lamp", "Compact lamp for reading and studying.", 799, image("photo-1507473885765-e6ed057f782c"), "Lifestyle", 15, 1199, 4.4, 26, null],
  ["Bath Towel Set", "Soft absorbent towel set.", 649, image("photo-1600369671236-e74521d4b6ad"), "Lifestyle", 18, 949, 4.3, 24, null],
  ["Scented Diffuser", "Fragrance diffuser for home ambience.", 549, image("photo-1602874801007-bd458bb1b8b6"), "Lifestyle", 20, 799, 4.5, 31, "Trending"]
];

// Prepare insert statement
const insertProduct = db.prepare(`
  INSERT INTO products
  (name, description, price, image, category, stock, original_price, rating, reviews, badge)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

// Define insertion transaction BEFORE calling it
const insertProducts = db.transaction((items) => {
  for (const product of items) {
    const exists = db
      .prepare("SELECT id FROM products WHERE name = ?")
      .get(product[0]);

    if (!exists) {
      insertProduct.run(...product);
    }
  }
});

// Insert both collections
insertProducts(products);
insertProducts(lifestyleProducts);

// Show product count
const totalProducts = db
  .prepare("SELECT COUNT(*) AS total FROM products")
  .get();

console.log(`ShopEase database ready. Total products: ${totalProducts.total}`);

// Export database
module.exports = db;
