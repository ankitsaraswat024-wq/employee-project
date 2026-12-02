// Backend base URL. Override with REACT_APP_API_URL in frontend/.env if needed.
export const API_BASE_URL = (process.env.REACT_APP_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function handle(response, fallbackMessage) {
  if (response.ok) return response.json();
  let message = fallbackMessage;
  try {
    const body = await response.json();
    if (typeof body.detail === "string") message = body.detail;
    else if (Array.isArray(body.detail)) message = body.detail.map((d) => d.msg).join(", ");
  } catch (_) {
    /* response had no JSON body */
  }
  throw new Error(message);
}

export async function getEmployees() {
  const res = await fetch(`${API_BASE_URL}/employees/`);
  const data = await handle(res, "Failed to fetch employees");
  return data.employees;
}

export async function addEmployee(formData) {
  const res = await fetch(`${API_BASE_URL}/employees/`, { method: "POST", body: formData });
  return handle(res, "Failed to add employee");
}

export async function updateEmployee(id, formData) {
  const res = await fetch(`${API_BASE_URL}/employees/${id}`, { method: "PUT", body: formData });
  return handle(res, "Failed to update employee");
}

export async function deleteEmployee(id) {
  const res = await fetch(`${API_BASE_URL}/employees/${id}`, { method: "DELETE" });
  return handle(res, "Failed to delete employee");
}
