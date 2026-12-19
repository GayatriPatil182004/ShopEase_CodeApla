# ShopEase — Complete E-commerce Starter

A modern white-and-purple storefront built with Node.js 22, Express, SQLite, vanilla JavaScript and Razorpay Checkout.

## 1. Requirements
- Node.js **22 LTS**
- VS Code
- Internet connection (Google Fonts, product photos, Bootstrap Icons and Razorpay Checkout are loaded from CDNs)

Check Node:
```powershell
node -v
npm -v
```
The Node version should begin with `v22`.

## 2. Open the project
1. Extract the ZIP file.
2. Open the extracted `ShopEase_Complete` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Install packages:
```powershell
npm install
```
If Windows reports a file-lock/permission error, close other terminals and running Node processes, restart VS Code, then run `npm install` again.

## 3. Configure environment
Copy `.env.example` and name the copy `.env` (keep the leading dot). Open `.env` and set a long random `SESSION_SECRET`.

For Razorpay, add your **Test Mode** API keys:
```env
PORT=3000
SESSION_SECRET=put-a-long-random-secret-here
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_test_key_secret
```
Get test keys from the Razorpay Dashboard → Account & Settings → API Keys while Test Mode is selected. Never share or commit your secret key. Do not put the secret key in frontend JavaScript.

## 4. Run the website
```powershell
npm start
```
Open:
http://localhost:3000

Stop the server with `Ctrl + C`.

## 5. Features included
- Responsive white-and-purple storefront
- 20 sample products in Electronics, Fashion, Home and Lifestyle
- Search, category filtering and sorting
- Add-to-bag, quantity changes and remove item
- Wishlist stored in the browser
- Customer registration, login and logout
- SQLite database for users, products, orders and order items
- Razorpay order creation and server-side payment signature verification
- Basic admin API endpoints for products, order status and store summary

## 6. Make your account an admin (optional)
The public registration endpoint intentionally creates customer accounts only. To promote your own account, first register on the website. Stop the server with Ctrl+C, then open the database using a SQLite tool (for example, a SQLite VS Code extension) and run:
```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```
Admin API endpoints are documented in `server.js` under `/api/admin`. This starter does not include a graphical admin dashboard.

## 7. Important payment and production notes
- Start with Razorpay **Test Mode** only. Test successful, failed and dismissed payments before considering live mode.
- This is a learning/starter project, not a production-ready commerce platform.
- Before accepting real customer payments, add and test Razorpay webhooks/reconciliation, HTTPS, CSRF protection, rate limiting, a persistent production session store, input validation, inventory locking, refund handling, logging/monitoring, backups, privacy/terms/returns policies and a proper admin dashboard.
- The included session middleware uses its default in-memory store, which is not suitable for production.
- The checkout requires a signed-in customer and server-created Razorpay order. The secret key remains on the server.
- Product photos are remote Unsplash images; replace them with images you have rights to use.

## 8. Existing ShopEase database
This ZIP creates its own `database/shopease.db` when first run. It does not modify any existing ShopEase project or database. If you want to migrate your existing products/users/orders, back up the old database first and plan a migration rather than overwriting it.
