
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = {
  async request(endpoint, options = {}) {
    const token = sessionStorage.getItem("token");

    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "API request failed");
    }

    return data;
  },

  get(endpoint) {
    return this.request(endpoint, {
      method: "GET",
    });
  },

  post(endpoint, body) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  patch(endpoint, body) {
  return this.request(endpoint, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
},

};

export default api;
