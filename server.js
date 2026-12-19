const express = require("express");
const session = require("express-session");
const path = require("path");
const db = require("./database/database");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-secret-before-deployment",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 2 }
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

app.post("/api/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ message: "Enter name, valid email and password (at least 6 characters)." });
  try {
    const bcrypt = require("bcryptjs");
    const hash = await bcrypt.hash(password, 10);
    const result = db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)")
      .run(name.trim(), email.trim().toLowerCase(), hash);
    req.session.user = { id: result.lastInsertRowid, name: name.trim(), email: email.trim().toLowerCase() };
    res.status(201).json({ message: "Registration successful", user: req.session.user });
  } catch (err) {
    if (String(err).includes("UNIQUE")) return res.status(409).json({ message: "Email already registered." });
    res.status(500).json({ message: "Could not register user." });
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get((email || "").trim().toLowerCase());
  const bcrypt = require("bcryptjs");
  if (!user || !(await bcrypt.compare(password || "", user.password)))
    return res.status(401).json({ message: "Invalid email or password." });
  req.session.user = { id: user.id, name: user.name, email: user.email };
  res.json({ message: "Login successful", user: req.session.user });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Logged out" }));
});

app.get("/api/me", (req, res) => res.json({ user: req.session.user || null }));

app.post("/api/orders", (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Please log in before placing an order." });
  const { items, address } = req.body;
  if (!Array.isArray(items) || items.length === 0 || !address)
    return res.status(400).json({ message: "Your cart or delivery address is empty." });

  const createOrder = db.transaction(() => {
    let total = 0;
    const checkedItems = items.map(item => {
      const product = db.prepare("SELECT * FROM products WHERE id = ?").get(Number(item.productId));
      const quantity = Math.floor(Number(item.quantity));
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99)
        throw new Error("Invalid product or quantity.");
      total += product.price * quantity;
      return { product, quantity };
    });
    const order = db.prepare(
      "INSERT INTO orders (user_id, total, address, status) VALUES (?, ?, ?, ?)"
    ).run(req.session.user.id, total, address.trim(), "Placed");
    const insertItem = db.prepare(
      "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)"
    );
    checkedItems.forEach(({ product, quantity }) =>
      insertItem.run(order.lastInsertRowid, product.id, quantity, product.price));
    return { orderId: order.lastInsertRowid, total };
  });

  try {
    res.status(201).json({ message: "Order placed successfully", ...createOrder() });
  } catch (err) {
    res.status(400).json({ message: err.message || "Could not place order." });
  }
});

app.get("/api/orders", (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Please log in." });
  const orders = db.prepare(`
    SELECT o.id, o.total, o.address, o.status, o.created_at,
           GROUP_CONCAT(p.name || ' x ' || oi.quantity, ', ') AS items
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    JOIN products p ON p.id = oi.product_id
    WHERE o.user_id = ?
    GROUP BY o.id ORDER BY o.id DESC
  `).all(req.session.user.id);
  res.json(orders);
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`ShopEase running at http://localhost:${PORT}`));
