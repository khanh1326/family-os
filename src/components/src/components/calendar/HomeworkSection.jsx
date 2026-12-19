import { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { getMemberMeta } from '../../familyMembers';
import { KIDS } from './calendarConstants';

export default function HomeworkSection({ currentUser }) {
  const [items, setItems] = useState([]);
  const [selectedKid, setSelectedKid] = useState('all'); // 'all' | 'Tiger' | 'Ken'
  const [showForm, setShowForm] = useState(false);

  const [kid, setKid] = useState('Tiger');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [points, setPoints] = useState(10);

  useEffect(() => {
    fetchHomework();
  }, []);

  async function fetchHomework() {
    const { data } = await supabase
      .from('family_notes')
      .select('*')
      .like('content', '[HW]%')
      .order('created_at', { ascending: false });

    if (data) {
      const parsed = data.map((row) => {
        try {
          const payload = JSON.parse(row.content.replace('[HW]', ''));
          return { id: row.id, ...payload };
        } catch {
          return {
            id: row.id,
            kid: row.author_name || 'Tiger',
            subject: 'Khác',
            content: row.content,
            dueDate: '',
            points: 10,
            done: false,
          };
        }
      });
      setItems(parsed);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!content.trim()) return;
    const payload = {
      kid,
      subject: subject.trim() || 'Chung',
      content: content.trim(),
      dueDate,
      points: Number(points) || 10,
      done: false,
      assignedBy: currentUser || 'Ba Khánh',
    };
    const { error } = await supabase.from('family_notes').insert([
      {
        content: `[HW]${JSON.stringify(payload)}`,
        author_name: kid,
        is_pinned: false,
      },
    ]);
    if (!error) {
      setSubject('');
      setContent('');
      setShowForm(false);
      fetchHomework();
    }
  }

  async function toggleDone(item) {
    const { id, ...rest } = item;
    const updated = { ...rest, done: !item.done };
    const { error } = await supabase
      .from('family_notes')
      .update({ content: `[HW]${JSON.stringify(updated)}` })
      .eq('id', id);
    if (!error) {
      setItems((prev) =>
        prev.map((hw) => (hw.id === id ? { ...hw, done: !hw.done } : hw))
      );
    }
  }

  async function deleteItem(id) {
    await supabase.from('family_notes').delete().eq('id', id);
    setItems((prev) => prev.filter((hw) => hw.id !== id));
  }

  const filtered =
    selectedKid === 'all' ? items : items.filter((i) => i.kid === selectedKid);
  const sorted = [...filtered].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
  });

  const doneCount = filtered.filter((i) => i.done).length;
  const percent = filtered.length
    ? Math.round((doneCount / filtered.length) * 100)
    : 0;
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-4">
      {/* Thanh lọc học sinh + nút Giao bài mới */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedKid('all')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border transition cursor-pointer ${
              selectedKid === 'all'
                ? 'bg-slate-800 text-white border-slate-800 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Tất cả ({items.length})
          </button>
          {KIDS.map((k) => {
            const meta = getMemberMeta(k);
            const active = selectedKid === k;
            const pending = items.filter((i) => i.kid === k && !i.done).length;
            return (
              <button
                key={k}
                onClick={() => setSelectedKid(k)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold border transition cursor-pointer ${
                  active
                    ? `bg-gradient-to-r ${meta.avatarBg} text-white border-transparent shadow-sm`
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{meta.icon}</span>
                <span>{k}</span>
                <span className={active ? 'text-white/80' : 'text-slate-400'}>
                  ({pending} chưa xong)
                </span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setShowForm((v) => !v)}
          className="bg-gradient-to-r from-indigo-500 to-blue-600 hover:opacity-95 text-white font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
        >
          {showForm ? '✕ Đóng' : '+ Giao bài tập'}
        </button>
      </div>

      {/* Thanh tiến độ */}
      {filtered.length > 0 && (
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-1.5">
          <div className="flex justify-between text-xs font-bold text-slate-600">
            <span>Tiến độ hoàn thành bài tập</span>
            <span className="text-indigo-600">
              {doneCount}/{filtered.length} bài ({percent}%)
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-sky-500 rounded-full transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Form giao bài tập (ẩn mặc định) */}
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 md:p-5 border border-indigo-200 shadow-md space-y-3"
        >
          <div className="text-xs font-extrabold text-indigo-700 uppercase tracking-wide">
            + Giao bài tập về nhà mới
          </div>

          <div className="flex flex-wrap gap-2">
            {KIDS.map((k) => {
              const meta = getMemberMeta(k);
              const active = kid === k;
              return (
                <button
                  type="button"
                  key={k}
                  onClick={() => setKid(k)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? `bg-gradient-to-r ${meta.avatarBg} text-white border-transparent shadow-sm`
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {meta.icon} {k}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              placeholder="Môn học (VD: Toán, Anh, Văn...)"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="sm:col-span-3 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            />
            <input
              type="text"
              placeholder="Nội dung bài tập (VD: Làm bài 1-5 trang 42 SGK...)"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="sm:col-span-5 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="sm:col-span-2 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            />
            <input
              type="number"
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              placeholder="Điểm"
              className="sm:col-span-2 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-gradient-to-r from-indigo-500 to-blue-600 hover:opacity-95 text-white font-bold px-6 py-2.5 rounded-2xl text-sm shadow-sm cursor-pointer"
            >
              Giao bài
            </button>
          </div>
        </form>
      )}

      {/* Danh sách bài tập */}
      <div className="space-y-2.5">
        {sorted.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center text-slate-400 border border-dashed border-slate-200 text-sm">
            Chưa có bài tập về nhà nào.
          </div>
        ) : (
          sorted.map((item) => {
            const meta = getMemberMeta(item.kid);
            const isOverdue = !item.done && item.dueDate && item.dueDate < todayStr;
            return (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-3 p-4 rounded-3xl border transition-all ${
                  item.done
                    ? 'bg-emerald-50/50 border-emerald-200/70 opacity-70'
                    : isOverdue
                    ? 'bg-rose-50/50 border-rose-200 shadow-sm'
                    : 'bg-white border-slate-200/70 shadow-sm hover:shadow-md'
                }`}
              >
                <div
                  onClick={() => toggleDone(item)}
                  className="flex items-start gap-3.5 flex-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => {}}
                    className="w-5 h-5 mt-0.5 accent-indigo-600 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <div
                      className={`font-bold text-sm md:text-base ${
                        item.done ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {item.content}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold border ${meta.badge}`}
                      >
                        {meta.icon} {item.kid}
                      </span>
                      <span className="px-2 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700">
                        📘 {item.subject}
                      </span>
                      {item.dueDate && (
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            isOverdue
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isOverdue ? '⚠️ Trễ hạn: ' : '📅 Hạn: '}
                          {item.dueDate.split('-').reverse().join('/')}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-700">
                        ⭐ +{item.points} điểm
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => deleteItem(item.id)}
                  className="text-xs text-slate-400 hover:text-red-500 font-semibold px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer shrink-0"
                >
                  Xóa
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}