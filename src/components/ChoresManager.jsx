import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { FAMILY_MEMBERS, getMemberMeta, isAdmin } from '../familyMembers';

const PROGRESS_STEPS = [0, 25, 50, 75, 100];

export default function ChoresManager({ currentUser, userIsAdmin }) {
  const admin = userIsAdmin ?? isAdmin(currentUser);
  const [chores, setChores] = useState([]);
  const [filterMember, setFilterMember] = useState('all');
  const [showForm, setShowForm] = useState(false);

  // Form giao việc mới (chỉ Admin)
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('Tiger');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [points, setPoints] = useState(10);

  // State mở khung đánh giá của Admin
  const [reviewingId, setReviewingId] = useState(null);
  const [draftRating, setDraftRating] = useState(5);
  const [draftNote, setDraftNote] = useState('');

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
          return {
            id: row.id,
            title: payload.title || payload.task || payload.name || 'Việc nhà',
            assignee: payload.assignee || payload.member || row.author_name || 'Cả nhà',
            dueDate: payload.dueDate || '',
            points: Number(payload.points) || 10,
            progress: typeof payload.progress === 'number' ? payload.progress : payload.done ? 100 : 0,
            done: Boolean(payload.done),
            rating: Number(payload.rating) || 0,
            reviewNote: payload.reviewNote || '',
            assignedBy: payload.assignedBy || 'Ba Khánh',
          };
        } catch {
          return {
            id: row.id,
            title: row.content.replace('[CHORE]', ''),
            assignee: row.author_name || 'Cả nhà',
            dueDate: '',
            points: 10,
            progress: 0,
            done: false,
            rating: 0,
            reviewNote: '',
          };
        }
      });
      setChores(parsed);
    }
  }

  async function saveChore(item, patch) {
    const updated = { ...item, ...patch };
    const { id, ...payload } = updated;
    const { error } = await supabase
      .from('family_notes')
      .update({
        content: `[CHORE]${JSON.stringify(payload)}`,
        author_name: updated.assignee,
      })
      .eq('id', id);

    if (!error) {
      setChores((prev) => prev.map((c) => (c.id === id ? updated : c)));
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      assignee,
      dueDate,
      points: Number(points) || 10,
      progress: 0,
      done: false,
      rating: 0,
      reviewNote: '',
      assignedBy: currentUser || 'Ba Khánh',
    };
    const { error } = await supabase.from('family_notes').insert([
      {
        content: `[CHORE]${JSON.stringify(payload)}`,
        author_name: assignee,
        is_pinned: false,
      },
    ]);
    if (!error) {
      setTitle('');
      setShowForm(false);
      fetchChores();
    }
  }

  async function handleUpdateProgress(item, nextProgress) {
    await saveChore(item, {
      progress: nextProgress,
      done: nextProgress === 100,
    });
  }

  function openReview(item) {
    setReviewingId(item.id);
    setDraftRating(item.rating || 5);
    setDraftNote(item.reviewNote || '');
  }

  async function handleSaveReview(item) {
    await saveChore(item, {
      rating: draftRating,
      reviewNote: draftNote.trim(),
      progress: 100,
      done: true,
    });
    setReviewingId(null);
  }

  async function handleDelete(id) {
    await supabase.from('family_notes').delete().eq('id', id);
    setChores((prev) => prev.filter((c) => c.id !== id));
  }

  // PHÂN QUYỀN HIỂN THỊ:
  // Admin thấy tất cả. Thành viên chỉ thấy việc của chính mình hoặc "Cả nhà".
  const visibleChores = admin
    ? chores
    : chores.filter(
        (c) => c.assignee === currentUser || c.assignee === 'Cả nhà'
      );

  const filtered =
    admin && filterMember !== 'all'
      ? visibleChores.filter((c) => c.assignee === filterMember)
      : visibleChores;

  const sorted = [...filtered].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
  });

  const doneCount = visibleChores.filter((c) => c.done).length;
  const avgProgress = visibleChores.length
    ? Math.round(
        visibleChores.reduce((sum, c) => sum + (c.progress || 0), 0) /
          visibleChores.length
      )
    : 0;

  return (
    <div className="w-full p-3 md:p-5 space-y-4">
      {/* Banner Header */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 rounded-3xl p-5 text-white shadow-lg shadow-amber-200/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-2xl">
            ✅
          </div>
          <div>
            <h2 className="text-lg md:text-2xl font-extrabold">
              Phân công việc nhà
            </h2>
            <p className="text-amber-50 text-xs md:text-sm">
              {admin
                ? `${doneCount}/${visibleChores.length} việc xong • Tiến độ trung bình ${avgProgress}%`
                : `Việc được giao cho ${currentUser}: ${doneCount}/${visibleChores.length} hoàn thành`}
            </p>
          </div>
        </div>

        {admin && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-white text-orange-600 hover:bg-amber-50 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
          >
            {showForm ? '✕ Đóng' : '+ Giao việc mới'}
          </button>
        )}
      </div>

      {/* Bộ lọc theo thành viên (chỉ Admin mới thấy) */}
      {admin && (
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilterMember('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              filterMember === 'all'
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Tất cả ({chores.length})
          </button>
          {[...FAMILY_MEMBERS.map((m) => m.name), 'Cả nhà'].map((name) => {
            const meta = getMemberMeta(name);
            const active = filterMember === name;
            const count = chores.filter((c) => c.assignee === name).length;
            return (
              <button
                key={name}
                onClick={() => setFilterMember(name)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {meta.icon} {name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Form giao việc mới (chỉ Admin) */}
      {admin && showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 md:p-5 border border-amber-200 shadow-md space-y-3"
        >
          <div className="text-xs font-extrabold text-orange-700 uppercase tracking-wide">
            + Giao công việc mới (chỉ Admin & người nhận thấy)
          </div>

          <div className="flex flex-wrap gap-2">
            {[...FAMILY_MEMBERS.map((m) => m.name), 'Cả nhà'].map((name) => {
              const meta = getMemberMeta(name);
              const active = assignee === name;
              return (
                <button
                  type="button"
                  key={name}
                  onClick={() => setAssignee(name)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {meta.icon} {name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              placeholder="Tên công việc (VD: Rửa bát, Quét nhà, Gấp quần áo...)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-6 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              autoFocus
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200"
            />
            <input
              type="number"
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              placeholder="Điểm thưởng"
              className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold px-6 py-2.5 rounded-2xl text-sm shadow-sm cursor-pointer active:scale-95"
            >
              Giao việc
            </button>
          </div>
        </form>
      )}

      {/* Danh sách công việc */}
      <div className="space-y-3">
        {sorted.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-slate-400 border border-dashed border-slate-200 text-sm">
            Không có công việc nào được giao.
          </div>
        ) : (
          sorted.map((item) => {
            const meta = getMemberMeta(item.assignee);
            const progress = item.progress || 0;
            const isReviewing = reviewingId === item.id;

            return (
              <div
                key={item.id}
                className={`bg-white rounded-3xl p-4 border shadow-sm space-y-3 transition ${
                  item.done ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200/80'
                }`}
              >
                {/* Tiêu đề + người nhận + nút xóa (Admin) */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className={`font-extrabold text-sm md:text-base ${
                        item.done ? 'text-emerald-700' : 'text-slate-800'
                      }`}
                    >
                      {item.done ? '✅ ' : '📌 '}
                      {item.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                      <span className={`px-2 py-0.5 rounded-full font-bold border ${meta.badge}`}>
                        {meta.icon} {item.assignee}
                      </span>
                      {item.dueDate && (
                        <span className="px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-600">
                          📅 {item.dueDate.split('-').reverse().join('/')}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-700">
                        ⭐ +{item.points} điểm
                      </span>
                    </div>
                  </div>

                  {admin && (
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-xs text-slate-400 hover:text-rose-500 font-semibold px-2 py-1 rounded-lg hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      Xóa
                    </button>
                  )}
                </div>

                {/* THANH TIẾN ĐỘ THỰC HIỆN (0% -> 25% -> 50% -> 75% -> 100%) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-500">
                      Tiến độ thực hiện:{' '}
                      <span className={progress === 100 ? 'text-emerald-600' : 'text-orange-600'}>
                        {progress === 100
                          ? item.rating > 0
                            ? 'Đã đánh giá'
                            : 'Hoàn thành (chờ đánh giá)'
                          : progress > 0
                          ? 'Đang làm'
                          : 'Chưa bắt đầu'}
                      </span>
                    </span>
                    <span className="text-slate-700">{progress}%</span>
                  </div>

                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        progress === 100
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                          : 'bg-gradient-to-r from-amber-400 to-orange-500'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {PROGRESS_STEPS.map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => handleUpdateProgress(item, step)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          progress === step
                            ? step === 100
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-orange-500 text-white border-orange-500 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {step}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* PHẦN ĐÁNH GIÁ & NHẬN XÉT */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                      <span>Đánh giá:</span>
                      {item.rating > 0 ? (
                        <span className="text-amber-500 tracking-wider">
                          {'★'.repeat(item.rating)}
                          {'☆'.repeat(5 - item.rating)}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">Chưa đánh giá</span>
                      )}
                    </div>

                    {admin && !isReviewing && (
                      <button
                        onClick={() => openReview(item)}
                        className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-xl cursor-pointer transition"
                      >
                        {item.rating > 0 ? '✏️ Sửa đánh giá' : '⭐ Đánh giá'}
                      </button>
                    )}
                  </div>

                  {item.reviewNote && !isReviewing && (
                    <div className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                      💬 <span className="font-semibold">Nhận xét:</span> {item.reviewNote}
                    </div>
                  )}

                  {/* Form chấm sao & nhận xét của Admin */}
                  {admin && isReviewing && (
                    <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-3 space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-indigo-800 mr-1">Chấm sao:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setDraftRating(star)}
                            className={`text-xl cursor-pointer transition ${
                              star <= draftRating ? 'text-amber-400 scale-110' : 'text-slate-300'
                            }`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Nhận xét (VD: Làm rất sạch sẽ, lần sau cố gắng nhanh hơn nhé...)"
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setReviewingId(null)}
                          className="text-xs font-bold text-slate-500 px-3 py-1.5 rounded-xl cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveReview(item)}
                          className="text-xs font-bold bg-indigo-600 text-white px-4 py-1.5 rounded-xl cursor-pointer active:scale-95"
                        >
                          Lưu đánh giá
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
