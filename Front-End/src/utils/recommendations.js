// Picks products for one shopper from what they buy and what they like.
//
// Each category earns points: 3 for every order that contains it, plus 1 for
// each extra unit (up to 2, so one bulk order does not drown out habits), 2 for
// each favorite and 1 for each product in the cart. Cancelled orders do not
// count. Products are then ranked by their category's share of the points,
// with the rating and a current discount deciding between similar ones.
//
// Never suggested: sold-out products, and ones already in the cart or the
// favorites. Products bought before come after the new ones. Without any
// history the best rated products are returned and `personal` is false.

const BOUGHT = 3;
const EXTRA_UNITS_MAX = 2;
const FAVORITE = 2;
const IN_CART = 1;

const discountShare = (p) => (p.price > 0 ? Math.max(0, 1 - (p.finalPrice ?? p.price) / p.price) : 0);

// Up to 1.5 points, less than a strong category preference (up to 5).
const quality = (p) => (Number(p.rating) || 0) / 5 + discountShare(p) / 2;

export function recommendProducts({ products, orders = [], favorites = [], cart = [], limit = 6 }) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const points = new Map();
  const add = (category, value) => {
    if (category) points.set(category, (points.get(category) ?? 0) + value);
  };

  const bought = new Set();
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    const units = new Map();
    for (const item of order.items ?? []) {
      const product = byId.get(item.productID);
      if (!product) continue; // a bundle, or a product no longer sold
      bought.add(product.id);
      units.set(product.category, (units.get(product.category) ?? 0) + item.quantity);
    }
    units.forEach((count, category) => add(category, BOUGHT + Math.min(count - 1, EXTRA_UNITS_MAX)));
  }
  favorites.forEach((p) => add(p.category, FAVORITE));
  cart.forEach((item) => add(byId.get(item.productID)?.category, IN_CART));

  const total = [...points.values()].reduce((sum, value) => sum + value, 0);
  const skip = new Set([...favorites.map((p) => p.id), ...cart.map((item) => item.productID)]);
  const score = (p) => (total ? (5 * (points.get(p.category) ?? 0)) / total : 0) + quality(p);

  const items = products
    .filter((p) => !p.outOfStock && !skip.has(p.id))
    .map((product) => ({ product, again: bought.has(product.id), score: score(product) }))
    .sort((a, b) => a.again - b.again || b.score - a.score || b.product.id - a.product.id)
    .slice(0, limit)
    .map((entry) => entry.product);

  return { items, personal: total > 0 };
}
