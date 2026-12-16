let count = 0;
let total = 0;
let promoApplied = false; // false = promo nahi laga, true = laga hua hai

function addToCart(itemName, price) {
  count = count + 1;
  total = total + price;

  document.getElementById("cart-count").innerText = count;
  updateBill();

  const list = document.getElementById("cart-items");
  const li = document.createElement("li");
  li.innerText = itemName + " — Rs. " + price;
  list.appendChild(li);
}

function filterMenu(category) {
  const cards = document.querySelectorAll(".card");
  cards.forEach(function(card) {
    if (category === "all" || card.classList.contains(category)) {
      card.style.display = "block";
    } else {
      card.style.display = "none";
    }
  });
}

function clearCart() {
  count = 0;
  total = 0;
  document.getElementById("cart-count").innerText = 0;
  document.getElementById("total-bill").innerText = 0;
  document.getElementById("cart-items").innerHTML = "";
}

// Order confirm karne ka function
function placeOrder() {
  const name = document.getElementById("cust-name").value.trim();
  const phone = document.getElementById("cust-phone").value.trim();
  const address = document.getElementById("cust-address").value.trim();
  const statusMsg = document.getElementById("order-status");

  if (count === 0) {
    statusMsg.style.color = "#dc3545";
    statusMsg.innerText = "Pehle cart mein koi food item add karein!";
    return;
  }

  if (name === "" || phone === "" || address === "") {
    statusMsg.style.color = "#dc3545";
    statusMsg.innerText = "Meharbani karke naam, phone aur address mukammal likhein.";
    return;
  }

  statusMsg.style.color = "#28a745";
  statusMsg.innerText = "Shukriya " + name + "! Aap ka Rs. " + total + " ka order confirm ho gaya hai.";

  // Order ke baad cart aur form reset karein
  clearCart();
  document.getElementById("cust-name").value = "";
  document.getElementById("cust-phone").value = "";
  document.getElementById("cust-address").value = "";
}
function applyPromo() {
  const code = document.getElementById("promo-code").value.trim().toUpperCase();
  const msg = document.getElementById("discount-msg");

  if (code === "NAZAKTO10") {
    promoApplied = true;
    msg.innerText = "10% Discount applied!";
    msg.style.color = "green";
    updateBill();
  } else {
    promoApplied = false;
    msg.innerText = "Invalid promo code!";
    msg.style.color = "red";
    updateBill();
  }
}

function updateBill() {
  let discount = 0;
  if (promoApplied) {
    discount = total * 0.10;
  }
  const finalBill = total - discount;
  document.getElementById("total-bill").innerText = finalBill;
}