const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const folder = __dirname;
if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
const db = new Database(path.join(folder, "shopease.db"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL,
 email TEXT NOT NULL UNIQUE,
 password TEXT NOT NULL,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL,
 description TEXT,
 price REAL NOT NULL,
 old_price REAL,
 category TEXT,
 image TEXT,
 rating REAL DEFAULT 4.5
);
CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 total REAL NOT NULL,
 status TEXT DEFAULT 'Processing',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS order_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 order_id INTEGER NOT NULL,
 product_id INTEGER NOT NULL,
 quantity INTEGER NOT NULL,
 price REAL NOT NULL,
 FOREIGN KEY(order_id) REFERENCES orders(id),
 FOREIGN KEY(product_id) REFERENCES products(id)
);
`);
const count = db.prepare("SELECT COUNT(*) AS count FROM products").get().count;
if (!count) {
 const products = [
  ["Everyday Sneakers","Lightweight everyday sneakers with a clean, versatile look.",1899,2499,"Fashion","https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700",4.8],
  ["Wireless Headphones","Immersive sound, soft cushions and long-lasting comfort.",2499,3299,"Electronics","https://images.unsplash.com/photo-150 ғана",4.7],
  ["Minimal Backpack","A practical everyday backpack with a modern silhouette.",1299,1799,"Accessories","https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700",4.6],
  ["Smart Watch","Stay connected and keep track of your day in style.",3299,4299,"Electronics","https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700",4.5],
  ["Classic Sunglasses","A timeless frame made for sunny days.",899,1299,"Fashion","https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700",4.4],
  ["Desk Lamp","A warm, elegant lamp for your work or study space.",1499,1999,"Home","https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700",4.6],
  ["Ceramic Coffee Mug","A simple ceramic mug for your everyday coffee.",399,599,"Home","https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=700",4.7],
  ["Leather Wallet","A compact wallet with a refined everyday finish.",999,1399,"Accessories","https://images.unsplash.com/photo-1627123424574-724758594e93?w=700",4.5]
 ];
 const insert = db.prepare("INSERT INTO products (name,description,price,old_price,category,image,rating) VALUES (?,?,?,?,?,?,?)");
 const seed = db.transaction(rows => rows.forEach(row => insert.run(...row)));
 seed(products);
}
module.exports = db;
