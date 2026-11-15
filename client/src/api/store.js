import api from "./client";

export async function fetchCategories() {
  const { data } = await api.get("/categories");
  return data;
}

// params example: { category: 'satin-hijabs', sort: 'price_asc', page: 2 }
export async function fetchProducts(params = {}) {
  const { data } = await api.get("/products", { params });
  return data; // { products: [...], pagination: {...} }
}

export async function fetchProduct(slug) {
  const { data } = await api.get(`/products/${slug}`);
  return data;
}

// { freeDeliveryThreshold, wilayas: [{ code, name, home_fee, desk_fee }] }
export async function fetchDelivery() {
  const { data } = await api.get("/delivery");
  return data;
}

export async function createOrder(order) {
  const { data } = await api.post("/orders", order);
  return data; // { reference, status, subtotal, deliveryFee, total }
}
