import api from "./client";

// =====================================================================
// AUTHENTICATION
// =====================================================================

export async function loginRequest(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  return data; // { token, admin: { id, name, email } }
}

export async function fetchMe() {
  const { data } = await api.get("/auth/me");
  return data; // { id, name, email }
}

// =====================================================================
// CATEGORIES
// =====================================================================

export async function fetchAdminCategories() {
  const { data } = await api.get("/categories/admin/all");
  return data;
}

// id = null creates a category, a number updates it
// formData holds the fields + image
export async function saveCategory(id, formData) {
  const request = id
    ? api.put(`/categories/${id}`, formData)
    : api.post("/categories", formData);

  const { data } = await request;
  return data;
}

export async function deleteCategory(id) {
  await api.delete(`/categories/${id}`);
}

// =====================================================================
// PRODUCTS
// =====================================================================

// params: { search, category, status }
export async function fetchAdminProducts(params = {}) {
  const { data } = await api.get("/products/admin/all", { params });
  return data;
}

export async function fetchAdminProduct(id) {
  const { data } = await api.get(`/products/admin/${id}`);
  return data;
}

// id = null creates a product, a number updates it
export async function saveProduct(id, formData) {
  const request = id
    ? api.put(`/products/${id}`, formData)
    : api.post("/products", formData);

  const { data } = await request;
  return data;
}

export async function deleteProduct(id) {
  await api.delete(`/products/${id}`);
}

// =====================================================================
// ORDERS
// =====================================================================

// params: { status, search, wilaya, from, to, page, limit }
export async function fetchAdminOrders(params = {}) {
  const { data } = await api.get("/orders/admin/all", { params });
  return data; // { orders: [...], pagination: {...} }
}

export async function fetchOrderStats() {
  const { data } = await api.get("/orders/admin/stats");
  return data; // { pending, confirmed, cancelled, revenue }
}

export async function confirmOrderRequest(id) {
  const { data } = await api.patch(`/orders/${id}/confirm`);
  return data;
}

export async function cancelOrderRequest(id) {
  const { data } = await api.patch(`/orders/${id}/cancel`);
  return data;
}
// ---- Stats ----

// params: { from, to, group }   (dates as YYYY-MM-DD, group: day | week | month)
export async function fetchOverview(params = {}) {
  const { data } = await api.get('/stats/overview', { params })
  return data
}