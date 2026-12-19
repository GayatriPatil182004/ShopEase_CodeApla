const KEY="shopease_cart";
function getCart(){return JSON.parse(localStorage.getItem(KEY)||"[]")}
function saveCart(c){localStorage.setItem(KEY,JSON.stringify(c));renderCart()}
function money(n){return "₹"+Number(n).toLocaleString("en-IN")}
async function renderCart(){
 const root=document.getElementById("cart-items"),checkout=document.getElementById("checkout-area");const cart=getCart();
 if(!cart.length){root.innerHTML='<div class="empty">Your cart is empty. <a href="/">Start shopping</a>.</div>';checkout.innerHTML="";return}
 const products=await Promise.all(cart.map(async i=>({item:i,product:await fetch("/api/products/"+i.productId).then(r=>r.json())})));
 let total=0;root.innerHTML=products.map(({item,product})=>{if(!product.id)return "";total+=product.price*item.quantity;return `<div class="cart-row"><div class="cart-product"><img src="${product.image}" alt=""><div><b>${product.name}</b><p class="muted">${money(product.price)} each</p></div></div><input class="qty" type="number" min="1" max="99" value="${item.quantity}" onchange="changeQty(${product.id},this.value)"><b>${money(product.price*item.quantity)}</b><button class="remove" onclick="removeItem(${product.id})">Remove</button></div>`}).join("");
 checkout.innerHTML=`<div class="checkout"><h2>Order summary</h2><p>Total: <b>${money(total)}</b></p><label>Delivery address<input id="address" placeholder="Enter your full delivery address" required></label><button class="btn" onclick="placeOrder()">Place order</button><p id="checkout-message" class="message"></p></div>`;
}
function changeQty(id,value){const n=Math.max(1,Math.min(99,Math.floor(Number(value)||1)));const c=getCart();const item=c.find(i=>i.productId===id);if(item)item.quantity=n;localStorage.setItem(KEY,JSON.stringify(c));renderCart()}
function removeItem(id){saveCart(getCart().filter(i=>i.productId!==id))}
async function placeOrder(){const message=document.getElementById("checkout-message"),address=document.getElementById("address").value.trim();if(!address){message.textContent="Please enter your delivery address.";return}const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:getCart(),address})});const data=await response.json();if(!response.ok){message.textContent=data.message; if(response.status===401)setTimeout(()=>location.href="/login.html",1200);return}localStorage.removeItem(KEY);alert(`Order #${data.orderId} placed successfully! Total: ${money(data.total)}`);location.href="/orders.html"}
renderCart();
