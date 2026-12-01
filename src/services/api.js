const API_URL = import.meta.env.VITE_API_URL;
const API_TOKEN = import.meta.env.VITE_API_APP_TOKEN;

export async function apiFetch(endpoint, options = {}) {
  const userToken = localStorage.getItem("token");

  let response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "x-api-token": API_TOKEN,
        ...(userToken ? { Authorization: `Bearer ${userToken}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("No se pudo conectar con el servidor.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth:unauthorized"));
    }

    const errorMessage = data?.errors
      ? data.errors
          .map((error) => `${error.campo}: ${error.mensaje}`)
          .join("\n")
      : data?.message || `Error HTTP: ${response.status}`;

    const error = new Error(errorMessage);
    error.status = response.status;
    throw error;
  }

  return data;
}
