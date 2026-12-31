import { useEffect, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api, type Category, type Transaction, type Summary } from "@/lib/api"
import { useAuth } from "@/context/AuthContext"
import { useNavigate } from "react-router-dom"

export default function DashboardPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [summary, setSummary] = useState<Summary | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])

  const [amount, setAmount] = useState("")
  const [type, setType] = useState<"income" | "expense">("expense")
  const [categoryId, setCategoryId] = useState("")
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState("")

  const [newCatName, setNewCatName] = useState("")
  const [newCatType, setNewCatType] = useState<"income" | "expense">("expense")
  const [error, setError] = useState("")

  async function load() {
    try {
      const [s, c, t] = await Promise.all([
        api.summary(),
        api.categories(),
        api.transactions(),
      ])
      setSummary(s)
      setCategories(c)
      setTransactions(t)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data")
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function addTransaction(e: FormEvent) {
    e.preventDefault()
    setError("")
    try {
      await api.createTransaction({
        amount: Number(amount),
        type,
        category_id: Number(categoryId),
        date,
        note,
      })
      setAmount("")
      setNote("")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add transaction")
    }
  }

  async function addCategory(e: FormEvent) {
    e.preventDefault()
    setError("")
    try {
      await api.createCategory(newCatName, newCatType)
      setNewCatName("")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add category")
    }
  }

  async function removeTransaction(id: number) {
    await api.deleteTransaction(id)
    await load()
  }

  function handleLogout() {
    logout()
    navigate("/login")
  }

  return (
    <div className="min-h-screen bg-zinc-950 p-6 text-zinc-50">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">FinTrack</h1>
            <p className="text-sm text-zinc-400">{user?.email}</p>
          </div>
          <Button variant="outline" className="border-zinc-800 bg-zinc-900 text-zinc-100 hover:bg-zinc-800" onClick={handleLogout}>
            Log out
          </Button>
        </header>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {summary && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
              <CardHeader><CardTitle className="text-sm text-zinc-400">Income</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold text-green-400">{summary.income}</CardContent>
            </Card>
            <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
              <CardHeader><CardTitle className="text-sm text-zinc-400">Expense</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold text-red-400">{summary.expense}</CardContent>
            </Card>
            <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
              <CardHeader><CardTitle className="text-sm text-zinc-400">Balance</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold">{summary.balance}</CardContent>
            </Card>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
            <CardHeader><CardTitle>Add transaction</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addTransaction} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="amount">Amount</Label>
                  <Input id="amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="type">Type</Label>
                  <select id="type" value={type} onChange={(e) => setType(e.target.value as "income" | "expense")} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm">
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="category">Category</Label>
                  <select id="category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm" required>
                    <option value="">Select</option>
                    {categories.filter((c) => c.type === type).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="date">Date</Label>
                  <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="note">Note</Label>
                  <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
                <Button type="submit" className="w-full bg-blue-500 hover:bg-blue-400">Add</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
            <CardHeader><CardTitle>Add category</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addCategory} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="catName">Name</Label>
                  <Input id="catName" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="catType">Type</Label>
                  <select id="catType" value={newCatType} onChange={(e) => setNewCatType(e.target.value as "income" | "expense")} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm">
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
                <Button type="submit" className="w-full bg-blue-500 hover:bg-blue-400">Add category</Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
          <CardHeader><CardTitle>Transactions</CardTitle></CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-sm text-zinc-400">No transactions yet.</p>
            ) : (
              <ul className="divide-y divide-zinc-800">
                {transactions.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-sm">{t.note || "(no note)"}</p>
                      <p className="text-xs text-zinc-400">{t.date} · {t.type}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={t.type === "income" ? "text-green-400" : "text-red-400"}>{t.amount}</span>
                      <Button size="sm" variant="outline" className="border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-800" onClick={() => removeTransaction(t.id)}>Delete</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}