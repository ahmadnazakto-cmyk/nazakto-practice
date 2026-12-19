let count = 0;
let total = 0;
let promoApplied = false; // false = promo nahi laga, true = laga hua hai
const cartItems = [];
const cartStorageKey = "cartItems";
const promoStorageKey = "promoApplied";
const menuProducts = {
  "burger-zinger": { name: "Zinger Burger", price: 550 },
  "burger-beef-cheese": { name: "Beef Cheese Burger", price: 700 },
  "pizza-chicken-tikka": { name: "Chicken Tikka Pizza", price: 1200 },
  "pizza-fajita-supreme": { name: "Fajita Supreme Pizza", price: 1350 },
  "drink-mint-margarita": { name: "Mint Margarita", price: 250 },
  "drink-fresh-lime-soda": { name: "Fresh Lime Soda", price: 180 }
};
const restaurantOrders = [];
const orderStatuses = ["Pending", "Accepted", "Preparing", "Ready", "Completed"];
const ordersStorageKey = "restaurantOrders";

// Cart aur promo state ko browser storage mein save aur page load par restore karein.
function saveCart() {
  localStorage.setItem(cartStorageKey, JSON.stringify(cartItems));
}

function savePromo() {
  if (promoApplied) {
    localStorage.setItem(promoStorageKey, "true");
  } else {
    localStorage.removeItem(promoStorageKey);
  }
}

function getProductIdByName(name) {
  return Object.keys(menuProducts).find(function(productId) {
    return menuProducts[productId].name === name;
  });
}

function getSavedProductId(item) {
  if (item && typeof item.productId === "string" && menuProducts[item.productId]) {
    return item.productId;
  }
  return item && typeof item.name === "string" ? getProductIdByName(item.name) : undefined;
}

function loadCart() {
  const savedCart = localStorage.getItem(cartStorageKey);

  if (savedCart) {
    let savedItems;
    try {
      savedItems = JSON.parse(savedCart);
    } catch (error) {
      console.error("Could not restore cart from localStorage.", error);
      localStorage.removeItem(cartStorageKey);
    }

    if (Array.isArray(savedItems)) {
      savedItems.forEach(function(item) {
        const productId = getSavedProductId(item);
        if (productId && Number.isInteger(item.quantity) && item.quantity > 0) {
          cartItems.push({
            productId: productId,
            name: menuProducts[productId].name,
            price: menuProducts[productId].price,
            quantity: item.quantity
          });
        }
      });
    } else if (savedItems !== undefined) {
      console.error("Could not restore cart from localStorage: expected an array.");
      localStorage.removeItem(cartStorageKey);
    }
  }

  // Page reload par saved promo code aur uska message wapas dikhayein.
  if (localStorage.getItem(promoStorageKey) === "true") {
    promoApplied = true;
    document.getElementById("promo-code").value = "NAZAKTO10";
    const msg = document.getElementById("discount-msg");
    msg.innerText = "10% Discount applied!";
    msg.style.color = "green";
  } else {
    promoApplied = false;
    localStorage.removeItem(promoStorageKey);
  }

  saveCart();
  renderCart();
}

// Kitchen orders ko save, restore aur display karein.
function saveOrders() {
  localStorage.setItem(ordersStorageKey, JSON.stringify(restaurantOrders));
}

function loadOrders() {
  const savedOrders = localStorage.getItem(ordersStorageKey);

  if (savedOrders) {
    let parsedOrders;
    try {
      parsedOrders = JSON.parse(savedOrders);
    } catch (error) {
      console.error("Could not restore restaurant orders from localStorage.", error);
      localStorage.removeItem(ordersStorageKey);
    }

    if (Array.isArray(parsedOrders)) {
      parsedOrders.forEach(function(order) {
        const savedStatus = order && order.status === "Delivered"
          ? "Completed"
          : order && order.status;
        if (
          order &&
          typeof order.orderId === "string" &&
          typeof order.customerName === "string" &&
          Array.isArray(order.items) &&
          order.items.every(function(item) {
            const productId = getSavedProductId(item);
            return item &&
              productId &&
              typeof item.name === "string" &&
              typeof item.price === "number" &&
              Number.isFinite(item.price) &&
              Number.isInteger(item.quantity) &&
              item.quantity > 0;
          }) &&
          typeof order.totalBill === "number" &&
          Number.isFinite(order.totalBill) &&
          (orderStatuses.includes(savedStatus) || savedStatus === "Rejected")
        ) {
          restaurantOrders.push({
            orderId: order.orderId,
            customerName: order.customerName,
            items: order.items.map(function(item) {
              return {
                productId: getSavedProductId(item),
                name: item.name,
                price: item.price,
                quantity: item.quantity
              };
            }),
            totalBill: order.totalBill,
            status: savedStatus
          });
        }
      });
    } else if (parsedOrders !== undefined) {
      console.error("Could not restore restaurant orders from localStorage: expected an array.");
      localStorage.removeItem(ordersStorageKey);
    }
  }

  renderAdminOrders();
}

function renderAdminOrders() {
  const list = document.getElementById("admin-orders");
  list.innerHTML = "";

  if (restaurantOrders.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.innerText = "No orders yet.";
    list.appendChild(emptyMessage);
    return;
  }

  restaurantOrders.forEach(function(order) {
    const orderCard = document.createElement("article");
    orderCard.className = "admin-order";

    const orderTitle = document.createElement("h3");
    orderTitle.innerText = "Order " + order.orderId;

    const customer = document.createElement("p");
    customer.innerText = "Customer: " + order.customerName;

    const items = document.createElement("p");
    items.innerText = "Items: " + order.items.map(function(item) {
      return item.name + " × " + item.quantity;
    }).join(", ");

    const bill = document.createElement("p");
    bill.innerText = "Total: Rs. " + order.totalBill;

    const status = document.createElement("p");
    status.innerText = "Status: " + order.status;

    const statusActions = document.createElement("div");
    statusActions.className = "status-actions";

    if (order.status === "Pending") {
      const acceptButton = createStatusButton(order, "Accepted", "Accept Order");
      const rejectButton = createStatusButton(order, "Rejected", "Reject Order");
      statusActions.appendChild(acceptButton);
      statusActions.appendChild(rejectButton);
    } else {
      const statusIndex = orderStatuses.indexOf(order.status);
      const isTerminal = order.status === "Completed" || order.status === "Rejected";
      const nextStatus = orderStatuses[statusIndex + 1];
      const label = isTerminal ? order.status : "Mark as " + nextStatus;
      const statusButton = createStatusButton(order, nextStatus, label);
      statusButton.disabled = isTerminal;
      statusActions.appendChild(statusButton);
    }

    orderCard.appendChild(orderTitle);
    orderCard.appendChild(customer);
    orderCard.appendChild(items);
    orderCard.appendChild(bill);
    orderCard.appendChild(status);
    orderCard.appendChild(statusActions);
    list.appendChild(orderCard);
  });
}

function createStatusButton(order, nextStatus, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "status-btn";
  button.innerText = label;
  button.setAttribute("aria-label", label + " for order " + order.orderId);
  button.addEventListener("click", function() {
    updateOrderStatus(order.orderId, nextStatus);
  });
  return button;
}

function updateOrderStatus(orderId, nextStatus) {
  const order = restaurantOrders.find(function(savedOrder) {
    return savedOrder.orderId === orderId;
  });

  if (!order) {
    return;
  }

  const isPendingDecision = order.status === "Pending" &&
    (nextStatus === "Accepted" || nextStatus === "Rejected");
  const statusIndex = orderStatuses.indexOf(order.status);
  const isNextStatus = statusIndex >= 1 &&
    orderStatuses[statusIndex + 1] === nextStatus;

  if (!isPendingDecision && !isNextStatus) {
    return;
  }

  order.status = nextStatus;
  saveOrders();
  renderAdminOrders();
}

// Sirf Completed orders ko list aur localStorage dono se hatayein.
function clearCompletedOrders() {
  for (let index = restaurantOrders.length - 1; index >= 0; index -= 1) {
    if (restaurantOrders[index].status === "Completed") {
      restaurantOrders.splice(index, 1);
    }
  }

  saveOrders();
  renderAdminOrders();
}

// Dono demo screens ko switch karein; orders ka data shared localStorage mein rehta hai.
function setActiveView(viewId) {
  document.querySelectorAll(".view-panel").forEach(function(panel) {
    panel.hidden = panel.id !== viewId;
  });

  document.querySelectorAll(".view-switch-btn").forEach(function(button) {
    const isActive = button.getAttribute("data-view") === viewId;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

document.querySelectorAll(".view-switch-btn").forEach(function(button) {
  button.addEventListener("click", function() {
    setActiveView(button.getAttribute("data-view"));
  });
});

document.getElementById("clear-completed-orders").addEventListener("click", clearCompletedOrders);

// Cart items ko quantity ke saath render aur update karein.
function addToCart(productId) {
  const product = menuProducts[productId];
  if (!product) {
    console.error("Could not add an unknown menu product to the cart:", productId);
    return;
  }

  const existingItem = cartItems.find(function(item) {
    return item.productId === productId;
  });

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cartItems.push({
      productId: productId,
      name: product.name,
      price: product.price,
      quantity: 1
    });
  }

  saveCart();
  renderCart();
}

function changeQuantity(productId, change) {
  const item = cartItems.find(function(cartItem) {
    return cartItem.productId === productId;
  });

  if (!item) {
    return;
  }

  item.quantity += change;
  if (item.quantity === 0) {
    removeFromCart(productId);
    return;
  }

  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  const itemIndex = cartItems.findIndex(function(item) {
    return item.productId === productId;
  });

  if (itemIndex !== -1) {
    cartItems.splice(itemIndex, 1);
    saveCart();
    renderCart();
  }
}

function renderCart() {
  const list = document.getElementById("cart-items");
  list.innerHTML = "";

  count = 0;
  total = 0;

  cartItems.forEach(function(item) {
    count += item.quantity;
    total += item.price * item.quantity;

    const li = document.createElement("li");
    li.className = "cart-item";

    const details = document.createElement("span");
    details.className = "cart-item-details";
    details.innerText = item.name + " — Rs. " + item.price + " × " + item.quantity;

    const controls = document.createElement("div");
    controls.className = "cart-item-controls";

    const decreaseButton = document.createElement("button");
    decreaseButton.type = "button";
    decreaseButton.className = "quantity-btn";
    decreaseButton.innerText = "-";
    decreaseButton.setAttribute("aria-label", "Decrease " + item.name + " quantity");
    decreaseButton.addEventListener("click", function() {
      changeQuantity(item.productId, -1);
    });

    const increaseButton = document.createElement("button");
    increaseButton.type = "button";
    increaseButton.className = "quantity-btn";
    increaseButton.innerText = "+";
    increaseButton.setAttribute("aria-label", "Increase " + item.name + " quantity");
    increaseButton.addEventListener("click", function() {
      changeQuantity(item.productId, 1);
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-btn";
    removeButton.innerText = "Remove";
    removeButton.setAttribute("aria-label", "Remove " + item.name + " from cart");
    removeButton.addEventListener("click", function() {
      removeFromCart(item.productId);
    });

    controls.appendChild(decreaseButton);
    controls.appendChild(increaseButton);
    controls.appendChild(removeButton);
    li.appendChild(details);
    li.appendChild(controls);
    list.appendChild(li);
  });

  document.getElementById("cart-count").innerText = count;
  document.querySelector(".order-btn").disabled = count === 0;
  updateBill();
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

// Broken photo par fallback background ko show karein.
document.querySelectorAll(".card-image img").forEach(function(image) {
  function showImageFallback() {
    image.parentElement.classList.add("image-fallback");
  }

  image.addEventListener("error", showImageFallback);
  if (image.complete && image.naturalWidth === 0) {
    showImageFallback();
  }
});

function clearCart() {
  cartItems.length = 0;
  saveCart();
  count = 0;
  total = 0;
  promoApplied = false;
  savePromo();
  document.getElementById("cart-count").innerText = 0;
  document.getElementById("total-bill").innerText = 0;
  document.getElementById("cart-items").innerHTML = "";
  document.getElementById("promo-code").value = "";
  document.getElementById("discount-msg").innerText = "";
  document.querySelector(".order-btn").disabled = true;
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

  const phoneDigits = phone.replace(/\D/g, "");
  if (!/^\+?[0-9\s()-]+$/.test(phone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    statusMsg.style.color = "#dc3545";
    statusMsg.innerText = "Barah-e-karam valid phone number likhein (10 se 15 digits).";
    return;
  }

  // Discount ke baad final bill aur random Order ID banayein
  const finalPaid = document.getElementById("total-bill").innerText;
  let orderId;
  do {
    orderId = "NZK-" + Math.floor(1000 + Math.random() * 9000);
  } while (restaurantOrders.some(function(order) {
    return order.orderId === orderId;
  }));

  restaurantOrders.push({
    orderId: orderId,
    customerName: name,
    items: cartItems.map(function(item) {
      return {
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      };
    }),
    totalBill: Number(finalPaid),
    status: orderStatuses[0]
  });
  saveOrders();
  renderAdminOrders();

  statusMsg.style.color = "#28a745";
  statusMsg.innerText = "Shukriya " + name + "! Yeh training demo hai; koi real order ya payment nahi hui.";

  // Live Order Receipt Card bharein aur screen par dikhayein
  document.getElementById("rec-id").innerText = orderId;
  document.getElementById("rec-name").innerText = name;
  document.getElementById("rec-phone").innerText = phone;
  document.getElementById("rec-address").innerText = address;
  document.getElementById("rec-total").innerText = finalPaid;
  document.getElementById("order-receipt").style.display = "block";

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
    savePromo();
    msg.innerText = "10% Discount applied!";
    msg.style.color = "green";
    updateBill();
  } else {
    promoApplied = false;
    savePromo();
    msg.innerText = "Invalid promo code!";
    msg.style.color = "red";
    updateBilkksl();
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

loadCart();
loadOrders();