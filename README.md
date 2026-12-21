# NAZAKTO Partner — Demo Restaurant

A responsive restaurant-ordering demo for practicing menu browsing, checkout, and kitchen order management. This is a training project: it does not process real orders or payments.

**Live demo:** [ahmadnazakto-cmyk.github.io/nazakto-practice](https://ahmadnazakto-cmyk.github.io/nazakto-practice/)

## Features

- Loads menu items dynamically from `menu.json`.
- Provides live text search and category filters for burgers, pizzas, and drinks.
- Supports a quantity-based shopping cart and the `NAZAKTO10` 10% promo code. Cart and promo state are saved through `storage.js` in browser storage.
- Simulates order placement asynchronously with `async/await`, then displays a demo receipt.
- Includes a simulated kitchen view for managing order statuses; orders are saved in browser storage.
- Adapts to desktop and mobile screen sizes.
- Includes accessible labels, keyboard focus styles, live status messages, and an add-to-cart toast notification.

## Project structure

```text
.
├── index.html   # Customer and simulated kitchen views
├── style.css    # Responsive layout and visual styles
├── script.js    # Menu, cart, checkout, and kitchen interactions
├── storage.js   # Browser storage helpers and saved-data validation
├── menu.json    # Menu product data
└── README.md    # Project overview and local run instructions
```

## Run locally

Install Node.js and npm, then open a terminal in the project folder and run:

```bash
npx serve .
```

Open the local URL printed by `serve` in your browser. Serving the folder over HTTP is needed for the JavaScript modules and `menu.json` fetch to work correctly; opening `index.html` directly as a file will not work as expected.
