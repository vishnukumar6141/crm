import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "/api/contacts";
const STATUSES = ["New", "Contacted", "Qualified", "Won", "Lost"];
const EMPTY = { name: "", company: "", email: "", phone: "", status: "New", notes: "" };

async function call(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

const initials = (n) => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export default function App() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    try {
      setError("");
      setItems(await call(API, "GET"));
    } catch {
      setError("Can't reach the server.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function save(e) {
    e.preventDefault();
    try {
      if (form._id) {
        const u = await call(`${API}/${form._id}`, "PUT", form);
        setItems((p) => p.map((c) => (c._id === u._id ? u : c)));
      } else {
        const c = await call(API, "POST", form);
        setItems((p) => [c, ...p]);
      }
      setForm(null);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function setStatus(c, status) {
    try {
      const u = await call(`${API}/${c._id}`, "PUT", { status });
      setItems((p) => p.map((x) => (x._id === u._id ? u : x)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(c) {
    if (!window.confirm(`Delete ${c.name}?`)) return;
    try {
      await call(`${API}/${c._id}`, "DELETE");
      setItems((p) => p.filter((x) => x._id !== c._id));
    } catch (err) {
      setError(err.message);
    }
  }

  const stats = useMemo(() => {
    const n = (s) => items.filter((c) => c.status === s).length;
    return [
      ["Contacts", items.length],
      ["In pipeline", n("New") + n("Contacted") + n("Qualified")],
      ["Won", n("Won")],
      ["Lost", n("Lost")],
    ];
  }, [items]);

  const shown = items.filter((c) => {
    const text = `${c.name} ${c.company} ${c.email}`.toLowerCase();
    return text.includes(q.toLowerCase()) && (filter === "All" || c.status === filter);
  });

  return (
    <div className="shell">
      <header className="bar">
        <div>
          <h1>Relay CRM</h1>
          <p>Keep every customer conversation in one place.</p>
        </div>
        <button className="primary" onClick={() => setForm({ ...EMPTY })}>+ New contact</button>
      </header>

      <section className="stats">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <span className="stat-num">{value}</span>
            <span className="stat-label">{label}</span>
          </div>
        ))}
      </section>

      <section className="tools">
        <input className="search" placeholder="Search name, company or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">
          {["All", ...STATUSES].map((s) => (
            <button key={s} className={filter === s ? "chip on" : "chip"} onClick={() => setFilter(s)}>{s}</button>
          ))}
        </div>
      </section>

      {error && <p className="notice" role="alert">{error} <button onClick={load}>Retry</button></p>}

      {loading ? (
        <p className="empty">Loading. The first load can take up to a minute.</p>
      ) : shown.length === 0 ? (
        <p className="empty">No contacts match. Try another search or add a new one.</p>
      ) : (
        <ul className="list">
          {shown.map((c) => (
            <li className="card" key={c._id}>
              <div className="avatar">{initials(c.name)}</div>
              <div className="who">
                <strong>{c.name}</strong>
                <span>{c.company || "No company"}</span>
              </div>
              <div className="reach">
                <span>{c.email || "No email"}</span>
                <span>{c.phone || "No phone"}</span>
              </div>
              <select className={`status s-${c.status}`} value={c.status} onChange={(e) => setStatus(c, e.target.value)} aria-label={`Status for ${c.name}`}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <div className="acts">
                <button onClick={() => setForm({ ...c })}>Edit</button>
                <button className="del" onClick={() => remove(c)}>Delete</button>
              </div>
              {c.notes && <p className="notes">{c.notes}</p>}
            </li>
          ))}
        </ul>
      )}

      {form && (
        <div className="overlay" onClick={() => setForm(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2>{form._id ? "Edit contact" : "New contact"}</h2>
            {[["name", "Full name"], ["company", "Company"], ["email", "Email"], ["phone", "Phone"]].map(([k, label]) => (
              <label key={k}>{label}
                <input value={form[k]} required={k === "name"} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </label>
            ))}
            <label>Status
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Notes
              <textarea rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </label>
            <div className="modal-acts">
              <button type="button" className="ghost" onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
