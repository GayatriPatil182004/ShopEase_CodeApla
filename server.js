
require("dotenv").config();

const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const Razorpay = require("razorpay");
const crypto = require("crypto");

const db = require("./database/database");

const app = express();
const PORT = process.env.PORT || 3000;

// Trust Railway's reverse proxy in production
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "shopease-development-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    }
  })
);

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// Razorpay configuration
const razorpay =
  process.env.RAZORPAY_KEY_ID &&
  process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
      })
    : null;

// Authentication middleware
function requireUser(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({
      message: "Please login first."
    });
  }

  next();
}

// Home page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Get products with search, category and sorting
app.get("/api/products", (req, res) => {
  try {
    const {
      search = "",
      category = "",
      sort = ""
    } = req.query;

    let sql = "SELECT * FROM products WHERE stock > 0";
    const params = [];

    if (search.trim()) {
      sql += " AND (name LIKE ? OR description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category && category !== "All") {
      sql += " AND category = ?";
      params.push(category);
    }

    if (sort === "price-low") {
      sql += " ORDER BY price ASC";
    } else if (sort === "price-high") {
      sql += " ORDER BY price DESC";
    } else if (sort === "rating") {
      sql += " ORDER BY rating DESC";
    } else {
      sql += " ORDER BY id ASC";
    }

    const products = db.prepare(sql).all(...params);

    res.json(products);

  } catch (error) {
    console.error("Product loading error:", error);

    res.status(500).json({
      message: "Unable to load products."
    });
  }
});

// Get categories
app.get("/api/categories", (req, res) => {
  try {
    const categories = db
      .prepare(
        "SELECT DISTINCT category FROM products ORDER BY category"
      )
      .all();

    res.json([
      "All",
      ...categories.map(item => item.category)
    ]);

  } catch (error) {
    console.error("Category loading error:", error);

    res.status(500).json({
      message: "Unable to load categories."
    });
  }
});

// Register
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill in all fields."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters."
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(normalizedEmail);

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = db
      .prepare(
        "INSERT INTO users (name, email, password) VALUES (?, ?, ?)"
      )
      .run(name, normalizedEmail, hashedPassword);

    req.session.user = {
      id: result.lastInsertRowid,
      name,
      email: normalizedEmail
    };

    res.json({
      message: "Registration successful.",
      user: req.session.user
    });

  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      message: "Registration failed."
    });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get((email || "").toLowerCase().trim());

    if (
      !user ||
      !(await bcrypt.compare(password || "", user.password))
    ) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email
    };

    res.json({
      message: "Login successful.",
      user: req.session.user
    });

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Login failed."
    });
  }
});

// Current logged-in user
app.get("/api/me", (req, res) => {
  res.json({
    user: req.session.user || null
  });
});

// Logout
app.post("/api/logout", (req, res) => {
  req.session.destroy(error => {
    if (error) {
      return res.status(500).json({
        message: "Logout failed."
      });
    }

    res.clearCookie("connect.sid");

    res.json({
      message: "Logged out successfully."
    });
  });
});

// Create Razorpay order
app.post(
  "/api/payment/create-order",
  requireUser,
  async (req, res) => {
    try {
      if (!razorpay) {
        return res.status(503).json({
          message: "Razorpay keys are not configured."
        });
      }

      const { items } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          message: "Your cart is empty."
        });
      }

      let total = 0;

      for (const item of items) {
        const product = db
          .prepare(
            "SELECT * FROM products WHERE id = ? AND stock > 0"
          )
          .get(Number(item.productId));

        const quantity = Number(item.quantity);

        if (
          !product ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          return res.status(400).json({
            message: "Invalid product or quantity."
          });
        }

        if (quantity > product.stock) {
          return res.status(400).json({
            message: `Insufficient stock for ${product.name}.`
          });
        }

        total += product.price * quantity;
      }

      const order = await razorpay.orders.create({
        amount: Math.round(total * 100),
        currency: "INR",
        receipt: `shop_${Date.now()}`
      });

      res.json({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        key: process.env.RAZORPAY_KEY_ID
      });

    } catch (error) {
      console.error("Payment order error:", error);

      res.status(500).json({
        message: "Unable to create payment order."
      });
    }
  }
);

// Verify Razorpay payment signature
app.post("/api/payment/verify", requireUser, (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (
      !secret ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: "Payment details are incomplete."
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const actual = Buffer.from(razorpay_signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    ) {
      return res.status(400).json({
        message: "Payment verification failed."
      });
    }

    res.json({
      success: true,
      message: "Payment signature verified."
    });

  } catch (error) {
    console.error("Payment verification error:", error);

    res.status(500).json({
      message: "Payment verification failed."
    });
  }
});

// Start server
// PORT is declared only once in this file.
app.listen(PORT, "0.0.0.0", () => {
  console.log(`ShopEase running on port ${PORT}`);
});
