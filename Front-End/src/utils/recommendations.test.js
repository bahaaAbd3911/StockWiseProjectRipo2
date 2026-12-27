import assert from "node:assert/strict";
import { test } from "node:test";

import { recommendProducts } from "./recommendations.js";

const product = (id, category, extra = {}) => ({ id, category, price: 10, finalPrice: 10, rating: 3, outOfStock: false, ...extra });
const order = (status, ...items) => ({ status, items: items.map(([productID, quantity = 1]) => ({ productID, quantity })) });
const ids = (result) => result.items.map((p) => p.id);

const products = [
  product(1, "Phones"),
  product(2, "Phones"),
  product(3, "Books", { rating: 5 }),
  product(4, "Books", { rating: 1 }),
  product(5, "Phones", { outOfStock: true }),
];

test("without history: best rated first, not personal", () => {
  const result = recommendProducts({ products });
  assert.equal(result.personal, false);
  assert.equal(result.items[0].id, 3);
});

test("purchases lift their category; things already bought come last", () => {
  const result = recommendProducts({ products, orders: [order("delivered", [1])] });
  assert.equal(result.personal, true);
  assert.deepEqual(ids(result), [2, 3, 4, 1]);
});

test("cancelled orders and unknown products do not count", () => {
  const result = recommendProducts({ products, orders: [order("cancelled", [1]), order("delivered", [null], [99])] });
  assert.equal(result.personal, false);
});

test("favorites shape the list and are not suggested again", () => {
  assert.deepEqual(ids(recommendProducts({ products, favorites: [products[0]] })), [2, 3, 4]);
});

test("cart products are left out", () => {
  assert.ok(!ids(recommendProducts({ products, cart: [{ productID: 3 }] })).includes(3));
});

test("buying often counts more than one bulk order", () => {
  const orders = [order("delivered", [4, 50]), order("delivered", [1]), order("delivered", [1])];
  assert.equal(recommendProducts({ products, orders }).items[0].id, 2);
});

test("respects the limit", () => {
  assert.equal(recommendProducts({ products, limit: 2 }).items.length, 2);
});
