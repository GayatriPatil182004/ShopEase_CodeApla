const $ = (selector) => document.querySelector(selector);
const state = { products: [], category: "All", search: "", sort: "featured", cart: JSON.parse(localStorage.getItem("shopease-cart") || "[]"), wishlist: JSON.parse(localStorage.getItem("shopease-wishlist") || "[]"), user: null, registerMode: false };
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
function toast(message) { const el = $("#toast"); el.textContent = message; el.classList.add("show"); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2400); }
function saveCart() { localStorage.setItem("shopease-cart", JSON.stringify(state.cart)); updateCartCount(); }
function saveWishlist() { localStorage.setItem("shopease-wishlist", JSON.stringify(state.wishlist)); $("#wishCount").textContent = state.wishlist.length; }
function updateCartCount() { const count = state.cart.reduce((sum, item) => sum + item.quantity, 0); $("#cartCount").textContent = count; $("#drawerCount").textContent = `(${count})`; }
async function loadProducts() {
  const params = new URLSearchParams({ search: state.search, category: state.category, sort: state.sort });
  try { const response = await fetch(`/api/products?${params}`); state.products = await response.json(); renderProducts(); }
  catch { $("#productGrid").innerHTML = '<div class="empty-state">Could not load products. Please refresh the page.</div>'; }
}
function renderProducts() {
  $("#resultsCount").textContent = `${state.products.length} thoughtful finds`;
  if (!state.products.length) { $("#productGrid").innerHTML = '<div class="empty-state">No finds here yet. Try another search.</div>'; return; }
  $("#productGrid").innerHTML = state.products.map((p, index) => `
    <article class="product-card">
      <div class="product-image"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.src='https://placehold.co/600x600/f2effa/7655c9?text=ShopEase'">
        ${index < 3 ? '<span class="product-badge">JUST FOR YOU</span>' : ''}
        <button class="wish-button ${state.wishlist.includes(p.id) ? "active" : ""}" data-wish="${p.id}" aria-label="Add to wishlist"><i class="bi ${state.wishlist.includes(p.id) ? "bi-heart-fill" : "bi-heart"}"></i></button>
      </div>
      <div class="product-info"><div class="product-category">${escapeHtml(p.category)}</div><div class="product-name">${escapeHtml(p.name)}</div>
        <div class="product-rating">★★★★★ <span>${Number(p.rating).toFixed(1)} · ${p.stock} in stock</span></div>
        <div class="product-bottom"><div><span class="price">${money(p.price)}</span>${p.old_price ? `<span class="old-price">${money(p.old_price)}</span>` : ""}</div><button class="add-button" data-add="${p.id}"><i class="bi bi-plus"></i> Add</button></div>
      </div>
    </article>`).join("");
}
function addToCart(id) {
  const product = state.products.find(p => p.id === Number(id)) || null;
  if (!product) return;
  const found = state.cart.find(i => i.id === product.id);
  if (found) found.quantity = Math.min(10, found.quantity + 1); else state.cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, quantity: 1 });
  saveCart(); renderCart(); toast("Added to your bag ✦");
}
function renderCart() {
  const container = $("#cartItems");
  if (!state.cart.length) container.innerHTML = '<div class="empty-state">Your bag is waiting for a good find. ✦</div>';
  else container.innerHTML = state.cart.map(item => `<div class="cart-row"><img src="${escapeHtml(item.image)}" alt=""><div><h4>${escapeHtml(item.name)}</h4><p>${money(item.price)}</p><div class="qty-control"><button data-qty="${item.id}" data-delta="-1">−</button><span>${item.quantity}</span><button data-qty="${item.id}" data-delta="1">+</button></div></div><button class="remove-item" data-remove="${item.id}" aria-label="Remove"><i class="bi bi-trash3"></i></button></div>`).join("");
  const total = cartTotal(); $("#cartSubtotal").textContent = money(total); $("#checkoutTotal").textContent = money(total); updateCartCount();
}
function cartTotal() { return state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0); }
function openDrawer() { renderCart(); $("#overlay").classList.add("show"); $("#cartDrawer").classList.add("open"); }
function closeAll() { $("#overlay").classList.remove("show"); $("#cartDrawer").classList.remove("open"); document.querySelectorAll(".modal-wrap").forEach(m => m.classList.remove("show")); }
function showModal(id) { closeAll(); $("#"+id).classList.add("show"); }
function toggleWishlist(id) {
  id = Number(id); state.wishlist = state.wishlist.includes(id) ? state.wishlist.filter(x => x !== id) : [...state.wishlist, id];
  saveWishlist(); renderProducts(); toast(state.wishlist.includes(id) ? "Saved to your wishlist" : "Removed from wishlist");
}
function setAuthMode(register) {
  state.registerMode = register; $("#authTitle").innerHTML = register ? "Create your <em>account.</em>" : "Sign in <em>and shop.</em>";
  $("#nameField").hidden = !register; $("#authName").required = register;
  $("#authSubmit").innerHTML = register ? 'Create account <i class="bi bi-arrow-right"></i>' : 'Sign in <i class="bi bi-arrow-right"></i>';
  $("#authSwitchText").textContent = register ? "Already have an account?" : "New to ShopEase?";
  $("#authSwitch").textContent = register ? "Sign in" : "Create an account"; $("#authMessage").textContent = "";
}
async function refreshUser() { const r = await fetch("/api/me"); const data = await r.json(); state.user = data.user; $("#accountBtn").title = state.user ? `Signed in as ${state.user.name}` : "Account"; }
async function handleAuth(event) {
  event.preventDefault(); const endpoint = state.registerMode ? "/api/register" : "/api/login";
  const body = { email: $("#authEmail").value, password: $("#authPassword").value, name: $("#authName").value };
  const response = await fetch(endpoint, { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) { $("#authMessage").textContent = data.error || "Please try again."; return; }
  state.user = data.user; closeAll(); toast(`Welcome${state.user.name ? ", " + state.user.name : ""}!`); if (state.cart.length) showModal("checkoutModal");
}
async function beginCheckout() {
  if (!state.cart.length) return toast("Your bag is empty.");
  if (!state.user) { setAuthMode(false); showModal("authModal"); return; }
  showModal("checkoutModal");
}
async function payNow() {
  const message = $("#checkoutMessage"); message.textContent = "";
  if (!window.Razorpay) { message.textContent = "Razorpay checkout could not load. Check your internet connection."; return; }
  $("#payBtn").disabled = true; $("#payBtn").textContent = "Preparing secure checkout...";
  try {
    const response = await fetch("/api/payment/create-order", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({items:state.cart.map(i=>({id:i.id,quantity:i.quantity}))}) });
    const order = await response.json(); if (!response.ok) throw new Error(order.error || "Could not create order.");
    const options = {
      key: order.key, amount: order.amount, currency: order.currency, name: "ShopEase", description: "Your ShopEase order", order_id: order.orderId,
      prefill: { name: state.user.name, email: state.user.email },
      theme: { color: "#7854d8" },
      handler: async function (result) {
        const verify = await fetch("/api/payment/verify", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(result) });
        const verified = await verify.json();
        if (!verify.ok) { message.textContent = verified.error || "Payment verification failed. Contact support with your payment ID."; return; }
        state.cart = []; saveCart(); renderCart(); closeAll(); toast(`Payment successful! Order #${verified.orderId}`); await loadProducts();
      },
      modal: { ondismiss: () => { $("#payBtn").disabled = false; $("#payBtn").innerHTML = 'Pay securely with Razorpay <i class="bi bi-lock"></i>'; } }
    };
    const checkout = new Razorpay(options);
    checkout.on("payment.failed", response => { message.textContent = response.error.description || "Payment failed. Please try again."; });
    checkout.open();
  } catch (error) { message.textContent = error.message; }
  finally { $("#payBtn").disabled = false; $("#payBtn").innerHTML = 'Pay securely with Razorpay <i class="bi bi-lock"></i>'; }
}

$("#productGrid").addEventListener("click", event => {
  const add = event.target.closest("[data-add]"); const wish = event.target.closest("[data-wish]");
  if (add) addToCart(add.dataset.add); if (wish) toggleWishlist(wish.dataset.wish);
});
$("#categoryPills").addEventListener("click", event => { const button = event.target.closest("[data-category]"); if (!button) return; state.category = button.dataset.category; document.querySelectorAll(".category-pill").forEach(b => b.classList.toggle("active", b === button)); loadProducts(); });
$("#searchInput").addEventListener("input", event => { state.search = event.target.value.trim(); clearTimeout(loadProducts.timer); loadProducts.timer = setTimeout(loadProducts, 250); });
$("#sortSelect").addEventListener("change", event => { state.sort = event.target.value; loadProducts(); });
$("#cartBtn").addEventListener("click", openDrawer);
$("#overlay").addEventListener("click", closeAll);
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", closeAll));
$("#cartItems").addEventListener("click", event => {
  const qty = event.target.closest("[data-qty]"); const remove = event.target.closest("[data-remove]");
  if (qty) { const item = state.cart.find(i => i.id === Number(qty.dataset.qty)); if (item) item.quantity = Math.max(0, Math.min(10, item.quantity + Number(qty.dataset.delta))); state.cart = state.cart.filter(i => i.quantity > 0); saveCart(); renderCart(); }
  if (remove) { state.cart = state.cart.filter(i => i.id !== Number(remove.dataset.remove)); saveCart(); renderCart(); }
});
$("#checkoutBtn").addEventListener("click", beginCheckout);
$("#payBtn").addEventListener("click", payNow);
$("#accountBtn").addEventListener("click", async () => { await refreshUser(); if (state.user) { if (confirm(`Signed in as ${state.user.name}. Sign out?`)) { await fetch("/api/logout",{method:"POST"}); state.user=null; toast("You are signed out."); } } else { setAuthMode(false); showModal("authModal"); } });
$("#authForm").addEventListener("submit", handleAuth);
$("#authSwitch").addEventListener("click", () => setAuthMode(!state.registerMode));
$("#wishlistBtn").addEventListener("click", () => { state.category = "All"; state.search = ""; $("#searchInput").value = ""; loadProducts().then(() => { state.products = state.products.filter(p => state.wishlist.includes(p.id)); renderProducts(); toast(`${state.wishlist.length} saved item(s)`); }); });
$("#newsletterForm").addEventListener("submit", event => { event.preventDefault(); toast("Thanks for joining the ShopEase list!"); event.target.reset(); });
$("#mobileMenu").addEventListener("click", () => $(".main-nav").classList.toggle("open"));
$("#year").textContent = new Date().getFullYear();
saveWishlist(); updateCartCount(); renderCart(); refreshUser().then(loadProducts);
