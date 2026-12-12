import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const today = () => new Date().toISOString().slice(0, 10);

function Form({ title, action, onSubmit, children }) {
  const [busy, setBusy] = useState(false);
  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.target;
    setBusy(true);
    if (await onSubmit(Object.fromEntries(new FormData(form)))) form.reset();
    setBusy(false);
  }
  return (
    <form onSubmit={handleSubmit}>
      <h2>{title}</h2>
      {children}
      <button disabled={busy}>{action}</button>
    </form>
  );
}

export default function App() {
  const [components, setComponents] = useState([]);
  const [loans, setLoans] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [items, open] = await Promise.all([api('/components'), api('/loans')]);
    setComponents(items);
    setLoans(open);
  }, []);

  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);

  // Runs a change, refreshes both lists and reports whether it worked.
  async function run(path, method, body) {
    try {
      setError('');
      await api(path, method, body);
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }

  const shown = components.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <main>
      <h1>LabTrack</h1>
      <p>Issue and return electronics lab components.</p>
      {error && <p className="error" role="alert">{error}</p>}

      <div className="forms">
        <Form title="Add component" action="Add component"
          onSubmit={(v) => run('/components', 'POST', { ...v, total: Number(v.total) })}>
          <input name="name" placeholder="Name" maxLength="80" required />
          <input name="category" placeholder="Category" maxLength="40" required />
          <input name="total" type="number" min="1" placeholder="Total units" required />
        </Form>

        <Form title="Issue component" action="Issue"
          onSubmit={(v) => run('/loans', 'POST', { ...v, quantity: Number(v.quantity) })}>
          <select name="component" aria-label="Component" required defaultValue="">
            <option value="" disabled>Choose a component</option>
            {components.filter((c) => c.available > 0).map((c) => (
              <option key={c._id} value={c._id}>{c.name} ({c.available} free)</option>
            ))}
          </select>
          <input name="student" placeholder="Student name" maxLength="80" required />
          <input name="rollNo" placeholder="Roll number" maxLength="20" required />
          <input name="quantity" type="number" min="1" placeholder="Quantity" required />
          <label>Due date <input name="dueDate" type="date" min={today()} required /></label>
        </Form>
      </div>

      <h2>Inventory</h2>
      <input type="search" placeholder="Search by name" value={search}
        onChange={(e) => setSearch(e.target.value)} />
      <div className="scroll"><table>
        <thead><tr><th>Name</th><th>Category</th><th>Available</th><th></th></tr></thead>
        <tbody>
          {shown.map((c) => (
            <tr key={c._id}>
              <td>{c.name}</td><td>{c.category}</td><td>{c.available} of {c.total}</td>
              <td>
                <button onClick={() => {
                  const value = window.prompt(`New total stock for ${c.name}:`, String(c.total));
                  if (value === null) return;
                  const total = Number(value);
                  if (!Number.isSafeInteger(total) || total < 1) {
                    setError('Total must be a positive whole number');
                    return;
                  }
                  run(`/components/${c._id}`, 'PATCH', { total });
                }}>Edit stock</button>
                <button onClick={() => window.confirm(`Delete ${c.name}?`)
                  && run(`/components/${c._id}`, 'DELETE')}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {!shown.length && <p>No components to show.</p>}

      <h2>Issued now</h2>
      <div className="scroll"><table>
        <thead><tr><th>Student</th><th>Component</th><th>Qty</th><th>Due</th><th></th></tr></thead>
        <tbody>
          {loans.map((l) => {
            const overdue = l.dueDate.slice(0, 10) < today();
            return (
              <tr key={l._id} className={overdue ? 'overdue' : ''}>
                <td>{l.student} ({l.rollNo})</td>
                <td>{l.component?.name}</td>
                <td>{l.quantity}</td>
                <td>{l.dueDate.slice(0, 10)}{overdue && ' (overdue)'}</td>
                <td><button onClick={() => run(`/loans/${l._id}/return`, 'PATCH')}>Return</button></td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
      {!loans.length && <p>Nothing is issued right now.</p>}
    </main>
  );
}
