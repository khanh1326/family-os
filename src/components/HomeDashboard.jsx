import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { getMemberMeta, isAdmin } from '../familyMembers';

function getDaysLeft(dateStr) {
  if (!dateStr) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const target = new Date(y, m - 1, d);
  return Math.round((target - now) / (1000 * 60 * 60 * 24));
}

export default function HomeDashboard({ currentUser, onNavigate }) {
  const userIsAdmin = isAdmin(currentUser);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [pendingChores, setPendingChores] = useState([]);
  const [pendingHw, setPendingHw] = useState([]);
  const [stats, setStats] = useState({
    events: 0,
    choresDone: 0,
    choresTotal: 0,
    hwDone: 0,
    hwTotal: 0,
    chi: 0,
    shoppingPending: 0,
    memories: 0,
  });

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    const today = new Date().toISOString().split('T')[0];
    const firstDayOfMonth = today.slice(0, 7) + '-01';

    const [notesRes, eventsRes, shopRes, financeRes, memRes] = await Promise.all([
      supabase
        .from('family_notes')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('family_events')
        .select('*')
        .neq('category', 'tkb')
        .gte('event_date', today)
        .order('event_date', { ascending: true })
        .order('start_time', { ascending: true }),
      supabase
        .from('shopping_items')
        .select('id', { count: 'exact', head: true })
        .eq('is_bought', false),
      supabase
        .from('family_transactions')
        .select('type, amount')
        .gte('transaction_date', firstDayOfMonth),
      supabase
        .from('family_memories')
        .select('id', { count: 'exact', head: true }),
    ]);

    let choresTotal = 0;
    let choresDone = 0;
    let hwTotal = 0;
    let hwDone = 0;
    const choresList = [];
    const hwList = [];

    if (notesRes.data) {
      const normalNotes = [];
      notesRes.data.forEach((n) => {
        const text = String(n.content || '');
        if (text.startsWith('[CHORE]')) {
          try {
            const payload = JSON.parse(text.replace('[CHORE]', ''));
            choresTotal += 1;
            if (payload.done) {
              choresDone += 1;
            } else {
              choresList.push({ id: n.id, ...payload });
            }
          } catch {
            // bỏ qua nếu lỗi parse
          }
        } else if (text.startsWith('[HW]')) {
          try {
            const payload = JSON.parse(text.replace('[HW]', ''));
            hwTotal += 1;
            if (payload.done) {
              hwDone += 1;
            } else {
              hwList.push({ id: n.id, ...payload });
            }
          } catch {
            // bỏ qua nếu lỗi parse
          }
        } else {
          normalNotes.push(n);
        }
      });
      setNotes(normalNotes.slice(0, 6));
    }

    hwList.sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    setPendingChores(choresList);
    setPendingHw(hwList);

    const evList = eventsRes.data || [];
    setUpcomingEvents(evList);

    let chi = 0;
    if (financeRes.data) {
      financeRes.data.forEach((t) => {
        if (t.type !== 'thu') chi += Number(t.amount) || 0;
      });
    }

    setStats({
      events: evList.length,
      choresDone,
      choresTotal,
      hwDone,
      hwTotal,
      chi,
      shoppingPending: shopRes.count || 0,
      memories: memRes.count || 0,
    });
  }

  async function addNote(e) {
    e.preventDefault();
    if (!newNote.trim()) return;
    const { error } = await supabase.from('family_notes').insert([
      {
        content: newNote.trim(),
        author_name: currentUser || 'Thành viên',
        is_pinned: false,
      },
    ]);
    if (!error) {
      setNewNote('');
      loadDashboard();
    }
  }

  async function deleteNote(id) {
    await supabase.from('family_notes').delete().eq('id', id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const choresPending = stats.choresTotal - stats.choresDone;
  const hwPending = stats.hwTotal - stats.hwDone;

  const MODULES = [
    {
      id: 'calendar',
      title: 'Lịch & TKB',
      meta: `${stats.events} lịch`,
      icon: '📅',
      color: 'bg-sky-50 text-sky-700 border-sky-200/70 hover:bg-sky-100',
    },
    {
      id: 'chores',
      title: 'Việc nhà',
      meta: `${choresPending} chưa xong`,
      icon: '✅',
      color: 'bg-amber-50 text-amber-700 border-amber-200/70 hover:bg-amber-100',
    },
    {
      id: 'finance',
      title: 'Thu chi',
      meta: `${stats.chi.toLocaleString('vi-VN')} đ`,
      icon: '💰',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 hover:bg-emerald-100',
      adminOnly: true,
    },
    {
      id: 'shopping',
      title: 'Mua sắm',
      meta: `${stats.shoppingPending} món`,
      icon: '🛒',
      color: 'bg-violet-50 text-violet-700 border-violet-200/70 hover:bg-violet-100',
    },
    {
      id: 'diary',
      title: 'Nhật ký',
      meta: `${stats.memories} kỷ niệm`,
      icon: '📸',
      color: 'bg-rose-50 text-rose-700 border-rose-200/70 hover:bg-rose-100',
    },
  ].filter((m) => !m.adminOnly || userIsAdmin);

  return (
    <div className="w-full p-3 md:p-5 space-y-5">
      {/* Header gọn gàng + 4 chỉ số quan trọng */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 rounded-3xl p-5 text-white shadow-lg shadow-blue-200/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-blue-100 text-[11px] font-semibold uppercase tracking-wider capitalize">
            {todayLabel}
          </p>
          <h2 className="text-xl md:text-2xl font-extrabold mt-0.5">
            Chào {currentUser || 'cả nhà'}! 👋
          </h2>
          <p className="text-blue-100 text-xs mt-1">
            Tổng hợp nhanh những việc & lịch quan trọng cần chú ý hôm nay.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            onClick={() => onNavigate('calendar')}
            className="bg-white/15 hover:bg-white/25 backdrop-blur-md rounded-2xl px-3.5 py-2.5 text-left transition cursor-pointer"
          >
            <div className="text-[11px] text-blue-100">📅 Sự kiện</div>
            <div className="text-lg font-extrabold leading-tight">{stats.events}</div>
          </button>
          <button
            onClick={() => onNavigate('calendar')}
            className="bg-white/15 hover:bg-white/25 backdrop-blur-md rounded-2xl px-3.5 py-2.5 text-left transition cursor-pointer"
          >
            <div className="text-[11px] text-blue-100">📝 Bài tập</div>
            <div className="text-lg font-extrabold leading-tight">{hwPending}</div>
          </button>
          <button
            onClick={() => onNavigate('chores')}
            className="bg-white/15 hover:bg-white/25 backdrop-blur-md rounded-2xl px-3.5 py-2.5 text-left transition cursor-pointer"
          >
            <div className="text-[11px] text-blue-100">✅ Việc nhà</div>
            <div className="text-lg font-extrabold leading-tight">{choresPending}</div>
          </button>
          <button
            onClick={() => onNavigate('shopping')}
            className="bg-white/15 hover:bg-white/25 backdrop-blur-md rounded-2xl px-3.5 py-2.5 text-left transition cursor-pointer"
          >
            <div className="text-[11px] text-blue-100">🛒 Cần mua</div>
            <div className="text-lg font-extrabold leading-tight">{stats.shoppingPending}</div>
          </button>
        </div>
      </div>

      {/* TRỌNG TÂM: Các thông tin cập nhật quan trọng */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Lịch & sự kiện sắp tới */}
        <section className="bg-white rounded-3xl p-4 md:p-5 border border-slate-200/70 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm md:text-base flex items-center gap-2">
              <span>📅</span> Lịch & sự kiện sắp tới
            </h3>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-xs font-bold text-sky-600 hover:underline cursor-pointer"
            >
              Xem tất cả ›
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="text-xs text-slate-400 bg-slate-50 rounded-2xl p-4 text-center border border-dashed border-slate-200">
              Không có sự kiện nào sắp tới.
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingEvents.slice(0, 4).map((ev) => {
                const daysLeft = getDaysLeft(ev.event_date);
                const member = getMemberMeta(ev.member_name);
                return (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-sky-50/60 border border-sky-100"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 text-sm truncate">
                        {ev.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <span>{member.icon} {ev.member_name || 'Cả nhà'}</span>
                        <span>•</span>
                        <span>
                          {ev.event_date?.slice(8, 10)}/{ev.event_date?.slice(5, 7)}
                          {ev.start_time ? ` ${ev.start_time}` : ''}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                        daysLeft === 0
                          ? 'bg-rose-500 text-white'
                          : daysLeft === 1
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-white text-sky-700 border border-sky-200'
                      }`}
                    >
                      {daysLeft === 0
                        ? 'Hôm nay'
                        : daysLeft === 1
                        ? 'Ngày mai'
                        : `Còn ${daysLeft} ngày`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Bài tập về nhà cần làm */}
        <section className="bg-white rounded-3xl p-4 md:p-5 border border-slate-200/70 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm md:text-base flex items-center gap-2">
              <span>📝</span> Bài tập chưa hoàn thành
            </h3>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              Mở bài tập ›
            </button>
          </div>

          {pendingHw.length === 0 ? (
            <div className="text-xs text-emerald-600 font-semibold bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
              🎉 Tuyệt vời! Không còn bài tập nào tồn đọng.
            </div>
          ) : (
            <div className="space-y-2">
              {pendingHw.slice(0, 4).map((hw) => {
                const isOverdue = hw.dueDate && hw.dueDate < todayStr;
                const member = getMemberMeta(hw.kid);
                return (
                  <div
                    key={hw.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${
                      isOverdue
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-indigo-50/50 border-indigo-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 text-sm truncate">
                        {hw.content}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <span>{member.icon} {hw.kid}</span>
                        <span>•</span>
                        <span>📘 {hw.subject}</span>
                      </div>
                    </div>
                    {hw.dueDate && (
                      <span
                        className={`shrink-0 text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                          isOverdue
                            ? 'bg-rose-500 text-white'
                            : 'bg-white text-indigo-700 border border-indigo-200'
                        }`}
                      >
                        {isOverdue ? 'Trễ hạn' : hw.dueDate.split('-').reverse().join('/')}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Việc nhà chưa xong */}
        <section className="bg-white rounded-3xl p-4 md:p-5 border border-slate-200/70 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm md:text-base flex items-center gap-2">
              <span>✅</span> Việc nhà đang chờ
            </h3>
            <button
              onClick={() => onNavigate('chores')}
              className="text-xs font-bold text-amber-600 hover:underline cursor-pointer"
            >
              Xem việc nhà ›
            </button>
          </div>

          {pendingChores.length === 0 ? (
            <div className="text-xs text-emerald-600 font-semibold bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
              🎉 Cả nhà đã hoàn thành xong hết việc nhà!
            </div>
          ) : (
            <div className="space-y-2">
              {pendingChores.slice(0, 4).map((ch) => {
                const assignee = ch.assignee || ch.member || 'Cả nhà';
                const member = getMemberMeta(assignee);
                return (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-amber-50/60 border border-amber-100"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 text-sm truncate">
                        {ch.title || ch.task || ch.name || 'Việc nhà'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {member.icon} {assignee}
                      </div>
                    </div>
                    {ch.points && (
                      <span className="shrink-0 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white text-amber-700 border border-amber-200">
                        +{ch.points}đ
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Thông báo / Lời nhắn nhanh */}
        <section className="bg-white rounded-3xl p-4 md:p-5 border border-slate-200/70 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm md:text-base flex items-center gap-2">
              <span>📢</span> Lời nhắn cho cả nhà
            </h3>
            <span className="text-[11px] font-bold text-slate-400">
              {notes.length} tin
            </span>
          </div>

          <form onSubmit={addNote} className="flex gap-2">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Nhắn nhanh cho cả nhà..."
              className="flex-1 px-3.5 py-2 text-xs md:text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs md:text-sm font-bold px-4 py-2 rounded-2xl shadow-sm cursor-pointer active:scale-95 transition"
            >
              Gửi
            </button>
          </form>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {notes.length === 0 ? (
              <div className="text-center py-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-xs">
                Chưa có lời nhắn nào.
              </div>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-xs md:text-sm font-medium text-slate-800">
                      {n.content}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {n.author_name || 'Thành viên'} •{' '}
                      {new Date(n.created_at).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteNote(n.id)}
                    className="text-[11px] text-slate-400 hover:text-rose-500 font-semibold cursor-pointer shrink-0"
                  >
                    Xóa
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* CÁC PHÂN HỆ (Để gọn phía dưới để chọn khi cần) */}
      <section className="pt-2 space-y-2.5">
        <div className="text-xs font-extrabold text-slate-400 uppercase tracking-wider px-1">
          Chọn nhanh phân hệ
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => onNavigate(m.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border transition cursor-pointer active:scale-[0.98] text-left ${m.color}`}
            >
              <span className="text-xl leading-none">{m.icon}</span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">{m.title}</div>
                <div className="text-[10px] opacity-80 truncate">{m.meta}</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
