const API_URL = import.meta.env.VITE_API_URL

function getToken() {
  return localStorage.getItem("token")
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || "Request failed")
  return data as T
}

export type User = { id: number; email: string }
export type AuthResponse = { access_token: string; user: User }
export type Category = { id: number; name: string; type: "income" | "expense" }
export type Transaction = {
  id: number
  amount: number
  type: "income" | "expense"
  note: string
  date: string
  category_id: number
}
export type Summary = {
  income: number
  expense: number
  balance: number
  expense_by_category: Record<string, number>
}

export const api = {
  register: (email: string, password: string) =>
    apiFetch<{ id: number; email: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    apiFetch<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  categories: () => apiFetch<Category[]>("/api/categories"),
  createCategory: (name: string, type: "income" | "expense") =>
    apiFetch<Category>("/api/categories", {
      method: "POST",
      body: JSON.stringify({ name, type }),
    }),
  deleteCategory: (id: number) =>
    apiFetch<{ deleted: number }>(`/api/categories/${id}`, { method: "DELETE" }),
  transactions: () => apiFetch<Transaction[]>("/api/transactions"),
  createTransaction: (payload: {
    amount: number
    type: "income" | "expense"
    category_id: number
    date: string
    note?: string
  }) =>
    apiFetch<Transaction>("/api/transactions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteTransaction: (id: number) =>
    apiFetch<{ deleted: number }>(`/api/transactions/${id}`, { method: "DELETE" }),
  summary: () => apiFetch<Summary>("/api/transactions/summary"),
}