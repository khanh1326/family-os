import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const OWNERS = ['Ba Khánh', 'Mẹ My'];

export default function WorkManager({ currentUser }) {
  const [tasks, setTasks] = useState([]);
  const [filterOwner, setFilterOwner] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState(OWNERS.includes(currentUser) ? currentUser : 'Ba Khánh');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [priority, setPriority] = useState('normal'); // normal | high
  const [note, setNote] = useState('');

  useEffect(() => {
    fetchTasks();
  }, []);

  async function fetchTasks() {
    const { data } = await supabase
      .from('family_notes')
      .select('*')
      .like('content', '[WORK]%')
      .order('created_at', { ascending: false });

    if (data) {
      const parsed = data
        .map((row) => {
          try {
            const payload = JSON.parse(row.content.replace('[WORK]', ''));
            return { id: row.id, ...payload };
          } catch {
            return null;
          }
        })
        .filter(Boolean);
      setTasks(parsed);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      owner,
      dueDate,
      priority,
      note: note.trim(),
      done: false,
    };
    const { error } = await supabase.from('family_notes').insert([
      {
        content: `[WORK]${JSON.stringify(payload)}`,
        author_name: owner,
        is_pinned: false,
      },
    ]);
    if (!error) {
      setTitle('');
      setNote('');
      setShowForm(false);
      fetchTasks();
    }
  }

  async function toggleDone(task) {
    const updated = { ...task, done: !task.done };
    const { id, ...payload } = updated;
    const { error } = await supabase
      .from('family_notes')
      .update({ content: `[WORK]${JSON.stringify(payload)}` })
      .eq('id', id);
    if (!error) {
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    }
  }

  async function handleDelete(id) {
    await supabase.from('family_notes').delete().eq('id', id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  const filtered =
    filterOwner === 'all' ? tasks : tasks.filter((t) => t.owner === filterOwner);
  const sorted = [...filtered].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
    return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
  });

  const pendingCount = tasks.filter((t) => !t.done).length;

  return (
    <div className="w-full p-3 md:p-5 space-y-4">
      <div className="bg-gradient-to-r from-slate-800 via-indigo-900 to-blue-800 rounded-3xl p-5 text-white shadow-lg flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-2xl">
            💼
          </div>
          <div>
            <h2 className="text-lg md:text-2xl font-extrabold">Công việc Ba & Mẹ</h2>
            <p className="text-indigo-200 text-xs md:text-sm">
              {pendingCount} đầu việc đang mở • Chỉ Admin mới thấy
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="bg-white text-slate-900 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm cursor-pointer active:scale-95"
        >
          {showForm ? '✕ Đóng' : '+ Thêm công việc'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['all', ...OWNERS].map((o) => (
          <button
            key={o}
            onClick={() => setFilterOwner(o)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              filterOwner === o
                ? 'bg-indigo-700 text-white border-indigo-700'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {o === 'all' ? `Tất cả (${tasks.length})` : o}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 border border-indigo-200 shadow-md space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <select
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              className="sm:col-span-3 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            >
              {OWNERS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Tên công việc / cuộc họp / deadline..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-5 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
              required
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="sm:col-span-2 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="sm:col-span-2 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            >
              <option value="normal">Bình thường</option>
              <option value="high">🔥 Gấp</option>
            </select>
            <input
              type="text"
              placeholder="Ghi chú thêm (nếu có)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="sm:col-span-12 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-2xl cursor-pointer active:scale-95"
            >
              Lưu công việc
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {sorted.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200">
            Không có công việc nào.
          </div>
        ) : (
          sorted.map((task) => (
            <div
              key={task.id}
              className={`rounded-2xl p-3.5 border shadow-sm flex items-start justify-between gap-2 transition ${
                task.done
                  ? 'bg-emerald-50/40 border-emerald-200'
                  : task.priority === 'high'
                  ? 'bg-rose-50/40 border-rose-200'
                  : 'bg-white border-slate-200/80'
              }`}
            >
              <label className="flex items-start gap-2.5 cursor-pointer min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={Boolean(task.done)}
                  onChange={() => toggleDone(task)}
                  className="mt-1 w-4 h-4 accent-indigo-700 cursor-pointer"
                />
                <div className="min-w-0">
                  <div
                    className={`text-sm font-bold ${
                      task.done ? 'line-through text-slate-400' : 'text-slate-800'
                    }`}
                  >
                    {task.priority === 'high' && !task.done ? '🔥 ' : ''}
                    {task.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                    <span className="px-2 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700">
                      {task.owner}
                    </span>
                    {task.dueDate && (
                      <span>📅 {task.dueDate.split('-').reverse().join('/')}</span>
                    )}
                  </div>
                  {task.note && (
                    <p className="text-xs text-slate-600 mt-1">{task.note}</p>
                  )}
                </div>
              </label>
              <button
                onClick={() => handleDelete(task.id)}
                className="text-xs text-slate-400 hover:text-rose-500 font-semibold cursor-pointer shrink-0"
              >
                Xóa
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}