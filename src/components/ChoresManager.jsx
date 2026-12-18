import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function ChoresManager({ currentUser }) {
  const [chores, setChores] = useState([]);
  const [task, setTask] = useState('');
  const [assignee, setAssignee] = useState(currentUser || '');
  const [points, setPoints] = useState(10);

  useEffect(() => {
    fetchChores();
  }, []);

  async function fetchChores() {
    const { data } = await supabase
      .from('family_notes')
      .select('*')
      .like('content', '[CHORE]%')
      .order('created_at', { ascending: false });

    if (data) {
      const parsed = data.map((row) => {
        try {
          const payload = JSON.parse(row.content.replace('[CHORE]', ''));
          return { id: row.id, ...payload };
        } catch {
          return {
            id: row.id,
            title: row.content,
            assignee: row.author_name || 'Cả nhà',
            points: 10,
            done: false,
          };
        }
      });
      setChores(parsed);
    }
  }

  async function addChore(e) {
    e.preventDefault();
    if (!task.trim()) return;
    const payload = {
      title: task.trim(),
      assignee: assignee.trim() || 'Cả nhà',
      points: Number(points) || 10,
      done: false,
    };
    const { error } = await supabase.from('family_notes').insert([
      {
        content: `[CHORE]${JSON.stringify(payload)}`,
        author_name: payload.assignee,
        is_pinned: false,
      },
    ]);
    if (!error) {
      setTask('');
      fetchChores();
    }
  }

  async function toggleDone(chore) {
    const updated = {
      title: chore.title,
      assignee: chore.assignee,
      points: chore.points,
      done: !chore.done,
    };
    const { error } = await supabase
      .from('family_notes')
      .update({ content: `[CHORE]${JSON.stringify(updated)}` })
      .eq('id', chore.id);
    if (!error) {
      setChores((prev) =>
        prev.map((c) => (c.id === chore.id ? { ...c, done: !c.done } : c))
      );
    }
  }

  async function deleteChore(id) {
    await supabase.from('family_notes').delete().eq('id', id);
    setChores((prev) => prev.filter((c) => c.id !== id));
  }

  // Bảng điểm khen thưởng theo thành viên
  const scores = chores
    .filter((c) => c.done)
    .reduce((acc, c) => {
      acc[c.assignee] = (acc[c.assignee] || 0) + (Number(c.points) || 0);
      return acc;
    }, {});

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-5">
      <h2 className="text-xl font-bold text-slate-800">
        ✅ Công việc gia đình & Chấm điểm
      </h2>

      {/* Bảng điểm khen thưởng */}
      {Object.keys(scores).length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 mb-2">
            🏆 Bảng điểm khen thưởng
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(scores)
              .sort((a, b) => b[1] - a[1])
              .map(([name, pts]) => (
                <div
                  key={name}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-semibold"
                >
                  {name}: {pts} điểm
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Form phân công việc */}
      <form
        onSubmit={addChore}
        className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="Công việc (VD: Rửa bát, Lau nhà, Nấu cơm...)"
          className="sm:col-span-6 px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="text"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          placeholder="Người phụ trách"
          className="sm:col-span-3 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />
        <input
          type="number"
          value={points}
          onChange={(e) => setPoints(e.target.value)}
          placeholder="Điểm"
          className="sm:col-span-3 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />
        <button
          type="submit"
          className="sm:col-span-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
        >
          + Phân công việc mới
        </button>
      </form>

      {/* Danh sách công việc */}
      <div className="space-y-2.5">
        {chores.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-dashed border-slate-200 text-sm">
            Chưa có công việc nào được phân công.
          </div>
        ) : (
          chores.map((c) => (
            <div
              key={c.id}
              className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
                c.done
                  ? 'bg-emerald-50/50 border-emerald-100 opacity-75'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div
                onClick={() => toggleDone(c)}
                className="flex items-center gap-3 flex-1 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={c.done}
                  onChange={() => {}}
                  className="w-5 h-5 accent-emerald-600 cursor-pointer"
                />
                <div>
                  <div
                    className={`font-medium text-sm ${
                      c.done ? 'line-through text-slate-400' : 'text-slate-800'
                    }`}
                  >
                    {c.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    👤 {c.assignee} • ⭐ {c.points} điểm
                  </div>
                </div>
              </div>
              <button
                onClick={() => deleteChore(c.id)}
                className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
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