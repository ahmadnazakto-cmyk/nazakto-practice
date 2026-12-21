
// Browser storage keys ko ek jagah rakhein.
const cartStorageKey = "cartItems";
const promoStorageKey = "promoApplied";
const ordersStorageKey = "restaurantOrders";

// localStorage errors ko log karein, taake app storage ke baghair bhi chal sake.
function readStorage(key, label) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error("Could not read " + label + " from localStorage.", error);
    return null;
  }
}

function removeStorage(key, label) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error("Could not remove " + label + " from localStorage.", error);
  }
}

function parseSavedArray(savedValue, key, label) {
  if (savedValue === null) {
    return [];
  }

  let parsedValue;
  try {
    parsedValue = JSON.parse(savedValue);
  } catch (error) {
    console.error("Could not restore " + label + " from localStorage.", error);
    removeStorage(key, label);
    return [];
  }

  if (!Array.isArray(parsedValue)) {
    console.error("Could not restore " + label + " from localStorage: expected an array.");
    removeStorage(key, label);
    return [];
  }

  return parsedValue;
}

function writeStorage(key, value, label) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Could not save " + label + " to localStorage.", error);
  }
}

function getProductIdByName(name, menuProducts) {
  return Object.keys(menuProducts).find(function(productId) {
    return menuProducts[productId].name === name;
  });
}

function getSavedProductId(item, menuProducts) {
  if (item && typeof item.productId === "string" && menuProducts[item.productId]) {
    return item.productId;
  }
  return item && typeof item.name === "string"
    ? getProductIdByName(item.name, menuProducts)
    : undefined;
}

// Cart data ko validate karke current menu ke mutabiq restore karein.
export function loadCart(menuProducts) {
  const savedItems = parseSavedArray(
    readStorage(cartStorageKey, "cart"),
    cartStorageKey,
    "cart"
  );

  return savedItems.reduce(function(items, item) {
    const productId = getSavedProductId(item, menuProducts);
    if (productId && Number.isInteger(item.quantity) && item.quantity > 0) {
      items.push({
        productId: productId,
        name: menuProducts[productId].name,
        price: menuProducts[productId].price,
        quantity: item.quantity
      });
    }
    return items;
  }, []);
}

export function saveCart(cartItems) {
  writeStorage(cartStorageKey, cartItems, "cart");
}

export function loadPromo() {
  const savedPromo = readStorage(promoStorageKey, "promo code");
  if (savedPromo === "true") {
    return true;
  }
  if (savedPromo !== null) {
    removeStorage(promoStorageKey, "promo code");
  }
  return false;
}

export function savePromo(promoApplied) {
  if (promoApplied) {
    try {
      localStorage.setItem(promoStorageKey, "true");
    } catch (error) {
      console.error("Could not save promo code to localStorage.", error);
    }
  } else {
    removeStorage(promoStorageKey, "promo code");
  }
}

// Saved orders ko validate karein aur purana Delivered status migrate karein.
export function loadOrders(menuProducts, orderStatuses) {
  const savedOrders = parseSavedArray(
    readStorage(ordersStorageKey, "restaurant orders"),
    ordersStorageKey,
    "restaurant orders"
  );

  return savedOrders.reduce(function(orders, order) {
    const savedStatus = order && order.status === "Delivered"
      ? "Completed"
      : order && order.status;
    const validItems = order &&
      Array.isArray(order.items) &&
      order.items.every(function(item) {
        return item &&
          getSavedProductId(item, menuProducts) &&
          typeof item.name === "string" &&
          typeof item.price === "number" &&
          Number.isFinite(item.price) &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0;
      });

    if (
      order &&
      typeof order.orderId === "string" &&
      typeof order.customerName === "string" &&
      validItems &&
      typeof order.totalBill === "number" &&
      Number.isFinite(order.totalBill) &&
      (orderStatuses.includes(savedStatus) || savedStatus === "Rejected")
    ) {
      orders.push({
        orderId: order.orderId,
        customerName: order.customerName,
        customerPhone: typeof order.customerPhone === "string"
          ? order.customerPhone
          : "Not provided",
        customerAddress: typeof order.customerAddress === "string"
          ? order.customerAddress
          : "Not provided",
        items: order.items.map(function(item) {
          return {
            productId: getSavedProductId(item, menuProducts),
            name: item.name,
            price: item.price,
            quantity: item.quantity
          };
        }),
        totalBill: order.totalBill,
        status: savedStatus
      });
    }
    return orders;
  }, []);
}

export function saveOrders(restaurantOrders) {
  writeStorage(ordersStorageKey, restaurantOrders, "restaurant orders");
}
