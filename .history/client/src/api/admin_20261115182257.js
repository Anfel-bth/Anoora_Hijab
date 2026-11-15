import api from "./client";

export async function loginRequest(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  return data; // { token, admin: { id, name, email } }
}

export async function fetchMe() {
  const { data } = await api.get("/auth/me");
  return data; // { id, name, email }
}
