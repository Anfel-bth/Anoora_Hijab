import api from "./client";

export async function loginRequest(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  return data; // { token, admin: { id, name, email } }
}

export async function fetchMe() {
  const { data } = await api.get("/auth/me");
  return data; // { id, name, email }
}

// ---- Categories ----

export async function fetchAdminCategories() {
  const { data } = await api.get("/categories/admin/all");
  return data;
}

// id = null creates a category, a number updates it. formData holds the fields + image.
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
