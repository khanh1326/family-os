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
  const [mobileTab, setMobileTab] = useState('events'); // 'events' | 'hw' | 'chores' | 'notes'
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
            if (payload.done) choresDone += 1;
            else choresList.push({ id: n.id, ...payload });
          } catch {
            // bỏ qua nếu lỗi parse
          }
        } else if (text.startsWith('[HW]')) {
          try {
            const payload = JSON.parse(text.replace('[HW]', ''));
            hwTotal += 1;
            if (payload.done) hwDone += 1;
            else hwList.push({ id: n.id, ...payload });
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
  const todayShort = new Date().toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });

  const choresPending = stats.choresTotal - stats.choresDone;
  const hwPending = stats.hwTotal - stats.hwDone;

  const MODULES = [
    {
      id: 'calendar',
      title: 'Lịch',
      meta: `${stats.events}`,
      icon: '📅',
      color: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      id: 'chores',
      title: 'Việc nhà',
      meta: `${choresPending}`,
      icon: '✅',
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      id: 'finance',
      title: 'Thu chi',
      meta: 'Admin',
      icon: '💰',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      adminOnly: true,
    },
    {
      id: 'shopping',
      title: 'Mua sắm',
      meta: `${stats.shoppingPending}`,
      icon: '🛒',
      color: 'bg-violet-50 text-violet-700 border-violet-200',
    },
    {
      id: 'diary',
      title: 'Nhật ký',
      meta: `${stats.memories}`,
      icon: '📸',
      color: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  ].filter((m) => !m.adminOnly || userIsAdmin);

  // Các khối nội dung dùng chung cho cả Mobile (tab) và Desktop (lưới 2x2)
  const renderEvents = () =>
    upcomingEvents.length === 0 ? (
      <div className="text-xs text-slate-400 bg-slate-50 rounded-2xl p-3 text-center border border-dashed border-slate-200">
        Không có sự kiện nào sắp tới.
      </div>
    ) : (
      <div className="space-y-1.5">
        {upcomingEvents.slice(0, 4).map((ev) => {
          const daysLeft = getDaysLeft(ev.event_date);
          const member = getMemberMeta(ev.member_name);
          return (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-sky-50/60 border border-sky-100"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                  {ev.title}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {member.icon} {ev.member_name || 'Cả nhà'} •{' '}
                  {ev.event_date?.slice(8, 10)}/{ev.event_date?.slice(5, 7)}
                  {ev.start_time ? ` ${ev.start_time}` : ''}
                </div>
              </div>
              <span
                className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  daysLeft === 0
                    ? 'bg-rose-500 text-white'
                    : daysLeft === 1
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-white text-sky-700 border border-sky-200'
                }`}
              >
                {daysLeft === 0 ? 'Hôm nay' : daysLeft === 1 ? 'Mai' : `${daysLeft}n`}
              </span>
            </div>
          );
        })}
      </div>
    );

  const renderHomework = () =>
    pendingHw.length === 0 ? (
      <div className="text-xs text-emerald-600 font-semibold bg-emerald-50 rounded-2xl p-3 text-center border border-emerald-100">
        🎉 Không còn bài tập nào tồn đọng.
      </div>
    ) : (
      <div className="space-y-1.5">
        {pendingHw.slice(0, 4).map((hw) => {
          const isOverdue = hw.dueDate && hw.dueDate < todayStr;
          const member = getMemberMeta(hw.kid);
          return (
            <div
              key={hw.id}
              className={`flex items-center justify-between gap-2 p-2.5 rounded-2xl border ${
                isOverdue
                  ? 'bg-rose-50/70 border-rose-200'
                  : 'bg-indigo-50/50 border-indigo-100'
              }`}
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                  {hw.content}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {member.icon} {hw.kid} • 📘 {hw.subject}
                </div>
              </div>
              {hw.dueDate && (
                <span
                  className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    isOverdue
                      ? 'bg-rose-500 text-white'
                      : 'bg-white text-indigo-700 border border-indigo-200'
                  }`}
                >
                  {isOverdue ? 'Trễ' : hw.dueDate.slice(8, 10) + '/' + hw.dueDate.slice(5, 7)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );

  const renderChores = () =>
    pendingChores.length === 0 ? (
      <div className="text-xs text-emerald-600 font-semibold bg-emerald-50 rounded-2xl p-3 text-center border border-emerald-100">
        🎉 Cả nhà đã xong hết việc nhà!
      </div>
    ) : (
      <div className="space-y-1.5">
        {pendingChores.slice(0, 4).map((ch) => {
          const assignee = ch.assignee || ch.member || 'Cả nhà';
          const member = getMemberMeta(assignee);
          return (
            <div
              key={ch.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-amber-50/60 border border-amber-100"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                  {ch.title || ch.task || ch.name || 'Việc nhà'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {member.icon} {assignee}
                </div>
              </div>
              {ch.points && (
                <span className="shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white text-amber-700 border border-amber-200">
                  +{ch.points}đ
                </span>
              )}
            </div>
          );
        })}
      </div>
    );

  const renderNotes = () => (
    <div className="space-y-2">
      <form onSubmit={addNote} className="flex gap-1.5">
        <input
          type="text"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Nhắn nhanh cho cả nhà..."
          className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer active:scale-95"
        >
          Gửi
        </button>
      </form>

      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
        {notes.length === 0 ? (
          <div className="text-center py-3 rounded-xl bg-slate-50 text-slate-400 text-xs">
            Chưa có lời nhắn nào.
          </div>
        ) : (
          notes.map((n) => (
            <div
              key={n.id}
              className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-800">{n.content}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {n.author_name || 'Thành viên'} •{' '}
                  {new Date(n.created_at).toLocaleDateString('vi-VN')}
                </p>
              </div>
              <button
                onClick={() => deleteNote(n.id)}
                className="text-[10px] text-slate-400 hover:text-rose-500 font-semibold cursor-pointer shrink-0"
              >
                Xóa
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full p-2.5 md:p-5 space-y-3 md:space-y-4">
      {/* 1. Banner chào siêu gọn */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 rounded-2xl px-4 py-3 text-white shadow-sm flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base md:text-xl font-extrabold truncate">
            Chào {currentUser || 'cả nhà'}! 👋
          </h2>
          <p className="text-[11px] text-blue-100">
            {hwPending} bài tập • {choresPending} việc nhà • {stats.shoppingPending} cần mua
          </p>
        </div>
        <span className="shrink-0 text-[11px] font-bold bg-white/20 px-2.5 py-1 rounded-full capitalize">
          {todayShort}
        </span>
      </div>

      {/* 2. CÁC PHẦN CHỌN PHÂN HỆ ĐẶT NGAY TRÊN CÙNG */}
      <div className="grid grid-cols-5 gap-1.5 md:gap-2.5">
        {MODULES.map((m) => (
          <button
            key={m.id}
            onClick={() => onNavigate(m.id)}
            className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl border transition active:scale-95 cursor-pointer ${m.color}`}
          >
            <span className="text-lg md:text-xl leading-none">{m.icon}</span>
            <span className="text-[10px] md:text-xs font-extrabold truncate max-w-full">
              {m.title}
            </span>
          </button>
        ))}
      </div>

      {/* 3. GIAO DIỆN ĐIỆN THOẠI: Cô đọng tất cả trong 1 thẻ có thanh tab */}
      <div className="lg:hidden bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="grid grid-cols-4 border-b border-slate-100 bg-slate-50/70 p-1 gap-1">
          {[
            { id: 'events', label: 'Lịch', icon: '📅', count: stats.events },
            { id: 'hw', label: 'Bài tập', icon: '📝', count: hwPending },
            { id: 'chores', label: 'Việc nhà', icon: '✅', count: choresPending },
            { id: 'notes', label: 'Nhắn', icon: '📢', count: notes.length },
          ].map((t) => {
            const active = mobileTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setMobileTab(t.id)}
                className={`py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition ${
                  active
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                <span className="flex items-center gap-0.5">
                  <span>{t.icon}</span>
                  <span>{t.count}</span>
                </span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-extrabold text-slate-700">
              {mobileTab === 'events' && 'Sự kiện sắp tới'}
              {mobileTab === 'hw' && 'Bài tập chưa hoàn thành'}
              {mobileTab === 'chores' && 'Việc nhà đang chờ'}
              {mobileTab === 'notes' && 'Lời nhắn cho cả nhà'}
            </span>
            {mobileTab !== 'notes' && (
              <button
                onClick={() =>
                  onNavigate(mobileTab === 'chores' ? 'chores' : 'calendar')
                }
                className="text-[11px] font-bold text-indigo-600"
              >
                Mở chi tiết ›
              </button>
            )}
          </div>

          {mobileTab === 'events' && renderEvents()}
          {mobileTab === 'hw' && renderHomework()}
          {mobileTab === 'chores' && renderChores()}
          {mobileTab === 'notes' && renderNotes()}
        </div>
      </div>

      {/* 4. GIAO DIỆN MÁY TÍNH: Lưới 2x2 thoáng rộng */}
      <div className="hidden lg:grid lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-3xl p-4 border border-slate-200/70 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm">📅 Lịch & sự kiện sắp tới</h3>
            <button onClick={() => onNavigate('calendar')} className="text-xs font-bold text-sky-600 hover:underline cursor-pointer">
              Xem tất cả ›
            </button>
          </div>
          {renderEvents()}
        </section>

        <section className="bg-white rounded-3xl p-4 border border-slate-200/70 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm">📝 Bài tập chưa hoàn thành</h3>
            <button onClick={() => onNavigate('calendar')} className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer">
              Mở bài tập ›
            </button>
          </div>
          {renderHomework()}
        </section>

        <section className="bg-white rounded-3xl p-4 border border-slate-200/70 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm">✅ Việc nhà đang chờ</h3>
            <button onClick={() => onNavigate('chores')} className="text-xs font-bold text-amber-600 hover:underline cursor-pointer">
              Xem việc nhà ›
            </button>
          </div>
          {renderChores()}
        </section>

        <section className="bg-white rounded-3xl p-4 border border-slate-200/70 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-sm">📢 Lời nhắn cho cả nhà</h3>
            <span className="text-[11px] font-bold text-slate-400">{notes.length} tin</span>
          </div>
          {renderNotes()}
        </section>
      </div>
    </div>
  );
}
