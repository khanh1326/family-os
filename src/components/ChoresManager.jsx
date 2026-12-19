import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function ChoresManager({ currentUser }) {
  const [chores, setChores] = useState([]);
  const [showForm, setShowForm] = useState(false);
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
      setShowForm(false);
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

  const doneCount = chores.filter((c) => c.done).length;
  const percent = chores.length ? Math.round((doneCount / chores.length) * 100) : 0;

  const scores = chores
    .filter((c) => c.done)
    .reduce((acc, c) => {
      acc[c.assignee] = (acc[c.assignee] || 0) + (Number(c.points) || 0);
      return acc;
    }, {});

  return (
    <div className="w-full p-3 md:p-5 space-y-5">
      <div className="relative overflow-hidden bg-gradient-to-r from-amber-500 to-orange-500 rounded-3xl p-5 md:p-6 text-white shadow-lg shadow-amber-200/60">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 blur-xl" />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shadow-inner">
                ✅
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-extrabold">Việc nhà & Chấm điểm</h2>
                <p className="text-amber-50 text-xs md:text-sm mt-0.5">
                  Đã hoàn thành {doneCount}/{chores.length} công việc ({percent}%)
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="bg-white text-orange-600 hover:bg-amber-50 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
            >
              {showForm ? '✕ Đóng' : '+ Thêm việc mới'}
            </button>
          </div>
          <div className="w-full h-2.5 bg-white/25 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Form phân công việc (ẩn mặc định) */}
      {showForm && (
        <form
          onSubmit={addChore}
          className="bg-white rounded-3xl p-4 md:p-5 border border-amber-200 shadow-md grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <input
            type="text"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Công việc (VD: Rửa chén, Lau nhà, Nấu cơm...)"
            className="sm:col-span-6 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            autoFocus
          />
          <input
            type="text"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            placeholder="Người phụ trách"
            className="sm:col-span-3 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          />
          <input
            type="number"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            placeholder="Điểm thưởng"
            className="sm:col-span-3 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          />
          <button
            type="submit"
            className="sm:col-span-12 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-95 text-white font-bold py-3 rounded-2xl text-sm shadow-sm cursor-pointer active:scale-[0.99] transition"
          >
            Lưu công việc
          </button>
        </form>
      )}

      {Object.keys(scores).length > 0 && (
        <div className="bg-white rounded-3xl p-4 border border-amber-200/70 shadow-sm">
          <div className="text-xs font-extrabold text-amber-700 uppercase tracking-wide mb-2.5">
            🏆 Bảng vàng khen thưởng
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(scores)
              .sort((a, b) => b[1] - a[1])
              .map(([name, pts], idx) => (
                <div
                  key={name}
                  className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 text-amber-900 text-sm font-bold flex items-center gap-1.5"
                >
                  <span>{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '⭐'}</span>
                  <span>{name}:</span>
                  <span className="text-orange-600">{pts} điểm</span>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {chores.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center text-slate-400 border border-dashed border-slate-200 text-sm space-y-2">
            <p>Chưa có công việc nào được phân công.</p>
            <button
              onClick={() => setShowForm(true)}
              className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
            >
              + Thêm công việc đầu tiên
            </button>
          </div>
        ) : (
          chores.map((c) => (
            <div
              key={c.id}
              className={`flex items-center justify-between gap-3 p-4 rounded-3xl border transition-all ${
                c.done
                  ? 'bg-emerald-50/60 border-emerald-200/70 opacity-75'
                  : 'bg-white border-slate-200/70 shadow-sm hover:shadow-md'
              }`}
            >
              <div
                onClick={() => toggleDone(c)}
                className="flex items-center gap-3.5 flex-1 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={c.done}
                  onChange={() => {}}
                  className="w-5 h-5 accent-emerald-600 cursor-pointer"
                />
                <div>
                  <div
                    className={`font-bold text-sm md:text-base ${
                      c.done ? 'line-through text-slate-400' : 'text-slate-800'
                    }`}
                  >
                    {c.title}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                      👤 {c.assignee}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold">
                      ⭐ +{c.points} điểm
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => deleteChore(c.id)}
                className="text-xs text-slate-400 hover:text-red-500 font-semibold px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer"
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