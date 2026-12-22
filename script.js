import { loadCart, loadOrders, loadPromo, saveCart, saveOrders, savePromo } from "./storage.js";

let count = 0;
let total = 0;
let promoApplied = false; // false = promo nahi laga, true = laga hua hai
const cartItems = [];
const menuProducts = {};
let activeCategory = "all";
const restaurantOrders = [];
const orderStatuses = ["Pending", "Accepted", "Preparing", "Ready", "Completed"];
let toastTimer;
let isSubmitting = false;

// Add-to-cart tasdeeq ko do seconds ke liye screen par dikhayein.
function showCartToast() {
  const toast = document.getElementById("cart-toast");
  window.clearTimeout(toastTimer);
  toast.innerText = "";
  toast.innerText = "Added to cart!";
  toast.classList.add("is-visible");

  toastTimer = window.setTimeout(function() {
    toast.classList.remove("is-visible");
    toast.innerText = "";
  }, 2000);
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

    const payment = document.createElement("p");
    payment.innerText = "Payment: " + order.paymentStatus + " (" + order.paymentRef + ")";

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
    orderCard.appendChild(payment);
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
  if (nextStatus === "Rejected" && order.paymentStatus === "Paid") {
    order.paymentStatus = "Refunded";
  }
  saveOrders(restaurantOrders);
  renderAdminOrders();
}

// Sirf Completed orders ko list aur localStorage dono se hatayein.
function clearCompletedOrders() {
  for (let index = restaurantOrders.length - 1; index >= 0; index -= 1) {
    if (restaurantOrders[index].status === "Completed") {
      restaurantOrders.splice(index, 1);
    }
  }

  saveOrders(restaurantOrders);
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

  saveCart(cartItems);
  renderCart();
  showCartToast();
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

  saveCart(cartItems);
  renderCart();
}

function removeFromCart(productId) {
  const itemIndex = cartItems.findIndex(function(item) {
    return item.productId === productId;
  });

  if (itemIndex !== -1) {
    cartItems.splice(itemIndex, 1);
    saveCart(cartItems);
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

// Menu data se cards banayein aur search/category dono filters lagayein.
function renderMenu(products) {
  const menu = document.getElementById("menu-items");
  menu.innerHTML = "";

  products.forEach(function(product) {
    const card = document.createElement("article");
    card.className = "card " + product.category;
    card.dataset.productId = product.id;
    card.dataset.category = product.category;
    card.dataset.searchText = product.name + " " + product.description;

    const imageBox = document.createElement("div");
    imageBox.className = "card-image";

    const image = document.createElement("img");
    image.alt = product.imageAlt;
    image.addEventListener("error", function() {
      imageBox.classList.add("image-fallback");
    });
    image.src = product.image;
    imageBox.appendChild(image);

    const title = document.createElement("h3");
    title.innerText = product.name;

    const description = document.createElement("p");
    description.innerText = product.description;

    const price = document.createElement("p");
    price.className = "price";
    price.innerText = "Rs. " + product.price;

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.innerText = "Add to Cart";
    addButton.setAttribute("aria-label", "Add " + product.name + " to cart");
    addButton.addEventListener("click", function() {
      addToCart(product.id);
    });

    card.appendChild(imageBox);
    card.appendChild(title);
    card.appendChild(description);
    card.appendChild(price);
    card.appendChild(addButton);
    menu.appendChild(card);
  });

  filterMenu(activeCategory);
}

function filterMenu(category) {
  activeCategory = category;
  document.querySelectorAll(".filters button").forEach(function(button) {
    button.setAttribute("aria-pressed", String(button.dataset.category === category));
  });
  applyMenuFilters();
}

function applyMenuFilters() {
  const searchTerm = document.getElementById("menu-search").value.trim().toLowerCase();
  const cards = document.querySelectorAll(".card");
  if (cards.length === 0) {
    return;
  }

  let visibleCount = 0;
  cards.forEach(function(card) {
    const matchesCategory = activeCategory === "all" ||
      card.dataset.category === activeCategory;
    const matchesSearch = card.dataset.searchText.toLowerCase().includes(searchTerm);
    const isVisible = matchesCategory && matchesSearch;
    card.style.display = isVisible ? "block" : "none";
    if (isVisible) {
      visibleCount += 1;
    }
  });

  document.getElementById("menu-status").innerText = visibleCount === 0
    ? "No menu items match these filters."
    : "";
}

async function loadMenu() {
  const status = document.getElementById("menu-status");
  status.innerText = "Loading menu...";

  try {
    const response = await fetch('./menu.json');
    if (!response.ok) {
      throw new Error("Menu request failed with status " + response.status);
    }

    const products = await response.json();
    const validProducts = Array.isArray(products) && products.every(function(product) {
      return product &&
        typeof product.id === "string" &&
        typeof product.name === "string" &&
        ["burgers", "pizzas", "drinks"].includes(product.category) &&
        typeof product.description === "string" &&
        typeof product.price === "number" &&
        Number.isFinite(product.price) &&
        typeof product.image === "string" &&
        typeof product.imageAlt === "string";
    });

    if (!validProducts || products.length === 0) {
      throw new Error("Menu data is missing or invalid.");
    }

    products.forEach(function(product) {
      if (menuProducts[product.id]) {
        throw new Error("Menu data has a duplicate product ID: " + product.id);
      }
      menuProducts[product.id] = {
        name: product.name,
        price: product.price
      };
    });

    restaurantOrders.push(...loadOrders(menuProducts, orderStatuses));
    renderAdminOrders();
    renderMenu(products);
    cartItems.push(...loadCart(menuProducts));
    promoApplied = loadPromo();
    if (promoApplied) {
      document.getElementById("promo-code").value = "NAZAKTO10";
      const msg = document.getElementById("discount-msg");
      msg.innerText = "10% Discount applied!";
      msg.style.color = "green";
    }
    renderCart();
  } catch (error) {
    console.error("Could not load the menu.", error);
    status.innerText = "Menu load nahi ho saka. Meharbani karke page refresh karein.";
    status.classList.add("menu-error");
  }
}

document.getElementById("menu-search").addEventListener("input", applyMenuFilters);

function clearCart() {
  cartItems.length = 0;
  saveCart(cartItems);
  count = 0;
  total = 0;
  promoApplied = false;
  savePromo(promoApplied);
  document.getElementById("cart-count").innerText = 0;
  document.getElementById("total-bill").innerText = 0;
  document.getElementById("cart-items").innerHTML = "";
  document.getElementById("promo-code").value = "";
  document.getElementById("discount-msg").innerText = "";
  document.querySelector(".order-btn").disabled = true;
}

// Order confirm karte waqt simulated network delay aur errors handle karein.
async function placeOrder() {
  if (isSubmitting) {
    return;
  }

  const name = document.getElementById("cust-name").value.trim();
  const phone = document.getElementById("cust-phone").value.trim();
  const address = document.getElementById("cust-address").value.trim();
  const statusMsg = document.getElementById("order-status");
  const orderButton = document.querySelector(".order-btn");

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

  if (document.getElementById("payment-outcome").value === "failed") {
    statusMsg.style.color = "#dc3545";
    statusMsg.innerText = "Payment failed — order not placed";
    return;
  }

  isSubmitting = true;
  orderButton.disabled = true;
  orderButton.innerText = "Placing order...";
  statusMsg.style.color = "#007bff";
  statusMsg.innerText = "Placing order...";

  let orderSaved = false;
  try {
    await new Promise(function(resolve) {
      setTimeout(resolve, 600);
    });

    // Menu data se final bill calculate karein, phir random IDs banayein.
    const subtotal = cartItems.reduce(function(sum, item) {
      return sum + menuProducts[item.productId].price * item.quantity;
    }, 0);
    const finalPaid = promoApplied ? subtotal * 0.9 : subtotal;
    let orderId;
    do {
      orderId = "NZK-" + Math.floor(1000 + Math.random() * 9000);
    } while (restaurantOrders.some(function(order) {
      return order.orderId === orderId;
    }));
    const paymentRef = "PAY-" + Math.floor(1000 + Math.random() * 9000);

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
      totalBill: finalPaid,
      status: orderStatuses[0],
      paymentStatus: "Paid",
      paymentRef: paymentRef
    });
    saveOrders(restaurantOrders);
    orderSaved = true;
    renderAdminOrders();

    statusMsg.style.color = "#28a745";
    statusMsg.innerText = "Shukriya " + name + "! Yeh training demo hai; koi real order ya payment nahi hui.";

    // Live Order Receipt Card bharein aur screen par dikhayein
    document.getElementById("rec-id").innerText = orderId;
    document.getElementById("rec-name").innerText = name;
    document.getElementById("rec-phone").innerText = phone;
    document.getElementById("rec-address").innerText = address;
    document.getElementById("rec-total").innerText = finalPaid;
    document.getElementById("rec-payment-status").innerText = "Paid";
    document.getElementById("rec-payment-ref").innerText = paymentRef;
    document.getElementById("order-receipt").style.display = "block";

    // Order ke baad cart aur form reset karein
    clearCart();
    document.getElementById("cust-name").value = "";
    document.getElementById("cust-phone").value = "";
    document.getElementById("cust-address").value = "";
  } catch (error) {
    console.error("Could not place the order.", error);
    if (orderSaved) {
      clearCart();
      document.getElementById("cust-name").value = "";
      document.getElementById("cust-phone").value = "";
      document.getElementById("cust-address").value = "";
      statusMsg.style.color = "#28a745";
      statusMsg.innerText = "Order place ho gaya, lekin receipt show nahi ho saki. Kitchen view check karein.";
    } else {
      statusMsg.style.color = "#dc3545";
      statusMsg.innerText = "Order place nahi ho saka. Meharbani karke dobara koshish karein.";
    }
  } finally {
    isSubmitting = false;
    orderButton.innerText = "Place Order";
    orderButton.disabled = count === 0;
  }
}

function applyPromo() {
  const code = document.getElementById("promo-code").value.trim().toUpperCase();
  const msg = document.getElementById("discount-msg");

  if (code === "NAZAKTO10") {
    promoApplied = true;
    savePromo(promoApplied);
    msg.innerText = "10% Discount applied!";
    msg.style.color = "green";
    updateBill();
  } else {
    promoApplied = false;
    savePromo(promoApplied);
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

// Module scope ke functions inline HTML onclick handlers ko available karein.
window.filterMenu = filterMenu;
window.addToCart = addToCart;
window.applyPromo = applyPromo;
window.placeOrder = placeOrder;
window.clearCart = clearCart;

loadMenu();