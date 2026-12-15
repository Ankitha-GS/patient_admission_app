// All talking to the Python backend happens here.
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status = 0, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors; // { fieldName: "message" } for validation problems
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError(
      "Can't reach the server. If it was idle, wait about a minute for it to wake up, then try again."
    );
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof data.detail === "string" ? data.detail : "Something went wrong. Please try again.";
    throw new ApiError(detail, res.status, data.errors || {});
  }
  return data;
}

export const api = {
  options: () => request("/api/options"),
  stats: () => request("/api/stats"),
  patients: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    const qs = params.toString();
    return request(`/api/patients${qs ? `?${qs}` : ""}`);
  },
  create: (body) => request("/api/patients", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/api/patients/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  discharge: (id) => request(`/api/patients/${id}/discharge`, { method: "PATCH" }),
  remove: (id) => request(`/api/patients/${id}`, { method: "DELETE" }),
};
