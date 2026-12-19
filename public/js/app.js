const CART_KEY = "shopease_cart";
function getCart(){return JSON.parse(localStorage.getItem(CART_KEY)||"[]")}
function saveCart(cart){localStorage.setItem(CART_KEY,JSON.stringify(cart));updateCartCount()}
function updateCartCount(){const el=document.getElementById("cart-count");if(el)el.textContent=getCart().reduce((s,i)=>s+i.quantity,0)}
function money(n){return "₹"+Number(n).toLocaleString("en-IN")}
async function addToCart(id){const cart=getCart();const found=cart.find(i=>i.productId===id);if(found)found.quantity++;else cart.push({productId:id,quantity:1});saveCart(cart);alert("Product added to cart!")}
async function loadProducts(){
 const root=document.getElementById("product-list");if(!root)return;
 try{const products=await fetch("/api/products").then(r=>r.json());root.innerHTML=products.map(p=>`
 <article class="product-card"><a href="/product.html?id=${p.id}"><img src="${p.image}" alt="${p.name}"></a>
 <div class="product-info"><p class="eyebrow">${p.category}</p><h3>${p.name}</h3><p class="price">${money(p.price)}</p>
 <div class="card-actions"><a class="outline-btn" href="/product.html?id=${p.id}">View details</a><button class="btn" onclick="addToCart(${p.id})">Add to cart</button></div></div></article>`).join("");
 }catch(e){root.textContent="Could not load products. Please refresh."}
}
async function loadOrders(){
 const root=document.getElementById("orders-list");if(!root)return;
 const response=await fetch("/api/orders");const data=await response.json();
 if(!response.ok){root.innerHTML='<div class="empty">Please <a href="/login.html">login</a> to view your orders.</div>';return}
 root.innerHTML=data.length?data.map(o=>`<div class="order-card"><div><b>Order #${o.id}</b><p class="muted">${o.items}</p><p class="muted">${o.created_at} · ${o.status}</p></div><b>${money(o.total)}</b></div>`).join(""):'<div class="empty">You have not placed any orders yet.</div>';
}
document.addEventListener("DOMContentLoaded",()=>{updateCartCount();loadProducts();fetch("/api/me").then(r=>r.json()).then(({user})=>{const login=document.getElementById("login-link"),reg=document.getElementById("register-link"),logout=document.getElementById("logout-btn");if(user){if(login)login.textContent="Hi, "+user.name;if(reg)reg.classList.add("hidden");if(logout){logout.classList.remove("hidden");logout.onclick=async()=>{await fetch("/api/logout",{method:"POST"});location.href="/"}}}}).catch(()=>{});});
