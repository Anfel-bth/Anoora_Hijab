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
