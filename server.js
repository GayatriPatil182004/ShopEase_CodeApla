const express = require("express");
const session = require("express-session");
const path = require("path");
const db = require("./database/database");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "shopease-change-this-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 24 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/products", (req, res) => {
  res.json(db.prepare("SELECT * FROM products ORDER BY id DESC").all());
});
app.get("/api/products/:id", (req, res) => {
  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
});
app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Please complete all fields." });
  if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters." });
  try {
    const result = db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)").run(name.trim(), email.trim().toLowerCase(), require("bcryptjs").hashSync(password, 10));
    req.session.userId = result.lastInsertRowid;
    req.session.userName = name.trim();
    res.json({ message: "Account created successfully.", user: { id: result.lastInsertRowid, name: name.trim(), email } });
  } catch (error) {
    res.status(409).json({ message: "That email may already be registered." });
  }
});
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(String(email || "").trim().toLowerCase());
  if (!user || !require("bcryptjs").compareSync(password || "", user.password)) return res.status(401).json({ message: "Incorrect email or password." });
  req.session.userId = user.id;
  req.session.userName = user.name;
  res.json({ message: "Welcome back!", user: { id: user.id, name: user.name, email: user.email } });
});
app.get("/api/me", (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = db.prepare("SELECT id, name, email FROM users WHERE id = ?").get(req.session.userId);
  res.json({ user: user || null });
});
app.post("/api/logout", (req, res) => req.session.destroy(() => res.json({ message: "Logged out." })));
app.post("/api/orders", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Please log in before placing an order." });
  const { items } = req.body;
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: "Your cart is empty." });
  try {
    const createOrder = db.transaction(() => {
      let total = 0;
      const validated = items.map(item => {
        const product = db.prepare("SELECT * FROM products WHERE id = ?").get(Number(item.id));
        const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1));
        if (!product) throw new Error("A product in your cart is unavailable.");
        total += product.price * quantity;
        return { product, quantity };
      });
      const order = db.prepare("INSERT INTO orders (user_id, total, status) VALUES (?, ?, ?)").run(req.session.userId, total, "Processing");
      const insertItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
      validated.forEach(({ product, quantity }) => insertItem.run(order.lastInsertRowid, product.id, quantity, product.price));
      return { id: order.lastInsertRowid, total };
    });
    res.json({ message: "Order placed successfully!", order: createOrder() });
  } catch (error) { res.status(400).json({ message: error.message || "Could not place order." }); }
});
app.get("/api/orders", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Please log in to view orders." });
  const orders = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC").all(req.session.userId);
  const items = db.prepare(`SELECT oi.*, p.name, p.image FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?`);
  res.json(orders.map(order => ({ ...order, items: items.all(order.id) })));
});
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`ShopEase is running at http://localhost:${PORT}`));
