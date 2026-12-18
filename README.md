# ShopEase - Modern White & Purple E-commerce

## Run in VS Code
1. Extract this ZIP.
2. Open the extracted `ShopEase_Modern_White_Purple` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run `npm install`.
5. Run `npm start`.
6. Open http://localhost:3000

Use Node.js 22 LTS. The database is created automatically at `database/shopease.db`.
Products are seeded automatically on the first run.

## Pages
- `/` homepage and product catalogue
- `/product.html?id=1` product details
- `/cart.html` shopping cart
- `/login.html` sign in
- `/register.html` account registration
- `/orders.html` order history

## Notes
- Cart contents are stored in the browser's localStorage.
- User accounts and orders are stored in SQLite.
- This is a learning/demo project. Before public deployment, set a strong SESSION_SECRET, configure secure cookies/HTTPS, add CSRF protection, validation, rate limiting, payment integration and production-grade session storage.
