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

// Component biểu đồ vòng tròn (Donut Chart) gọn nhẹ bằng SVG thuần
function DonutChart({ percent, color, label, sub }) {
  const safePercent = Math.max(0, Math.min(100, percent || 0));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePercent / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="8"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <span className="absolute text-sm font-extrabold text-slate-800">
          {safePercent}%
        </span>
      </div>
      <div className="text-xs font-extrabold text-slate-700 mt-1.5">{label}</div>
      <div className="text-[10px] font-medium text-slate-400">{sub}</div>
    </div>
  );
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
    choresAvgProgress: 0,
    hwDone: 0,
    hwTotal: 0,
    chi: 0,
    shoppingPending: 0,
    memories: 0,
  });

  useEffect(() => {
    loadDashboard();
  }, [currentUser]);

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
    let choresProgressSum = 0;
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
            const assignee = payload.assignee || payload.member || n.author_name || 'Cả nhà';
            // Admin thấy tất cả. Thành viên CHỈ thấy đúng việc giao cho chính mình.
            if (userIsAdmin || assignee === currentUser) {
              const prog = typeof payload.progress === 'number' ? payload.progress : payload.done ? 100 : 0;
              choresTotal += 1;
              choresProgressSum += prog;
              if (payload.done) choresDone += 1;
              else choresList.push({ id: n.id, ...payload, assignee, progress: prog });
            }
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
      setNotes(normalNotes.slice(0, 5));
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
      choresAvgProgress: choresTotal ? Math.round(choresProgressSum / choresTotal) : 0,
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
  const hwPercent = stats.hwTotal ? Math.round((stats.hwDone / stats.hwTotal) * 100) : 0;
  const choresPercent = stats.choresTotal ? Math.round((stats.choresDone / stats.choresTotal) * 100) : 0;

  return (
    <div className="w-full p-2.5 md:p-5 space-y-3">
      {/* Banner chào gọn gàng */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 rounded-2xl px-4 py-3 text-white shadow-sm flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base md:text-lg font-extrabold truncate">
            Chào {currentUser || 'cả nhà'}! 👋
          </h2>
          <p className="text-[11px] text-blue-100">
            {stats.events} lịch • {hwPending} bài tập • {choresPending} việc nhà • {stats.shoppingPending} cần mua
          </p>
        </div>
        <span className="shrink-0 text-[11px] font-bold bg-white/20 px-2.5 py-1 rounded-full capitalize">
          {todayShort}
        </span>
      </div>

      {/* KHU VỰC BIỂU ĐỒ TRỰC QUAN */}
      <section className="bg-white rounded-2xl p-3 md:p-4 border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-slate-800 text-xs md:text-sm">
            📊 Tổng quan tiến độ trực quan
          </h3>
          <span className="text-[10px] font-bold text-slate-400">
            Cập nhật tự động
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* 2 biểu đồ vòng tròn */}
          <div className="md:col-span-5 grid grid-cols-2 gap-2.5">
            <DonutChart
              percent={hwPercent}
              color="#4f46e5"
              label="Bài tập"
              sub={`${stats.hwDone}/${stats.hwTotal} đã xong`}
            />
            <DonutChart
              percent={choresPercent}
              color="#f59e0b"
              label="Việc nhà"
              sub={`${stats.choresDone}/${stats.choresTotal} đã xong`}
            />
          </div>

          {/* Biểu đồ thanh ngang so sánh */}
          <div className="md:col-span-7 space-y-2.5 bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-bold">
                <span className="text-indigo-700">📝 Hoàn thành bài tập</span>
                <span className="text-slate-600">{stats.hwDone}/{stats.hwTotal} ({hwPercent}%)</span>
              </div>
              <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-700"
                  style={{ width: `${hwPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-bold">
                <span className="text-amber-700">✅ Tiến độ trung bình việc nhà</span>
                <span className="text-slate-600">{stats.choresAvgProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-700"
                  style={{ width: `${stats.choresAvgProgress}%` }}
                />
              </div>
            </div>

            {/* Chỉ số phụ dạng badge màu */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="bg-white rounded-xl p-2 text-center border border-slate-100">
                <div className="text-xs font-extrabold text-sky-600">{stats.events}</div>
                <div className="text-[10px] text-slate-400 font-semibold">Sự kiện</div>
              </div>
              <div className="bg-white rounded-xl p-2 text-center border border-slate-100">
                <div className="text-xs font-extrabold text-violet-600">{stats.shoppingPending}</div>
                <div className="text-[10px] text-slate-400 font-semibold">Cần mua</div>
              </div>
              <div className="bg-white rounded-xl p-2 text-center border border-slate-100">
                <div className="text-xs font-extrabold text-rose-500">{stats.memories}</div>
                <div className="text-[10px] text-slate-400 font-semibold">Kỷ niệm</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 KHỐI THÔNG TIN QUAN TRỌNG */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* 1. Lịch & sự kiện sắp tới */}
        <section className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-xs md:text-sm">
              📅 Lịch sắp tới ({stats.events})
            </h3>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-[11px] font-bold text-sky-600 cursor-pointer hover:underline"
            >
              Xem hết ›
            </button>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-1.5">
              Không có sự kiện nào sắp tới.
            </p>
          ) : (
            <div className="space-y-1.5">
              {upcomingEvents.slice(0, 3).map((ev) => {
                const daysLeft = getDaysLeft(ev.event_date);
                const member = getMemberMeta(ev.member_name);
                return (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-sky-50/70 border border-sky-100"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 text-xs truncate">
                        {ev.title}
                      </div>
                      <div className="text-[10px] text-slate-500">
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
          )}
        </section>

        {/* 2. Bài tập chưa hoàn thành */}
        <section className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-xs md:text-sm">
              📝 Bài tập chưa xong ({hwPending})
            </h3>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-[11px] font-bold text-indigo-600 cursor-pointer hover:underline"
            >
              Mở bài tập ›
            </button>
          </div>
          {pendingHw.length === 0 ? (
            <p className="text-xs text-emerald-600 font-semibold text-center py-1.5">
              🎉 Hết bài tập tồn đọng!
            </p>
          ) : (
            <div className="space-y-1.5">
              {pendingHw.slice(0, 3).map((hw) => {
                const isOverdue = hw.dueDate && hw.dueDate < todayStr;
                const member = getMemberMeta(hw.kid);
                return (
                  <div
                    key={hw.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border ${
                      isOverdue
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-indigo-50/50 border-indigo-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 text-xs truncate">
                        {hw.content}
                      </div>
                      <div className="text-[10px] text-slate-500">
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
                        {isOverdue
                          ? 'Trễ'
                          : `${hw.dueDate.slice(8, 10)}/${hw.dueDate.slice(5, 7)}`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Việc nhà đang chờ */}
        <section className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-xs md:text-sm">
              ✅ Việc nhà đang chờ ({choresPending})
            </h3>
            <button
              onClick={() => onNavigate('chores')}
              className="text-[11px] font-bold text-amber-600 cursor-pointer hover:underline"
            >
              Xem hết ›
            </button>
          </div>
          {pendingChores.length === 0 ? (
            <p className="text-xs text-emerald-600 font-semibold text-center py-1.5">
              🎉 Đã xong hết việc nhà!
            </p>
          ) : (
            <div className="space-y-1.5">
              {pendingChores.slice(0, 3).map((ch) => {
                const assignee = ch.assignee || ch.member || 'Cả nhà';
                const member = getMemberMeta(assignee);
                const progress = typeof ch.progress === 'number' ? ch.progress : 0;
                return (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50/70 border border-amber-100"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 text-xs truncate">
                        {ch.title || ch.task || ch.name || 'Việc nhà'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {member.icon} {assignee} • Tiến độ {progress}%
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
          )}
        </section>

        {/* 4. Lời nhắn nhanh cho cả nhà */}
        <section className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-xs md:text-sm">
              📢 Lời nhắn cả nhà ({notes.length})
            </h3>
          </div>
          <form onSubmit={addNote} className="flex gap-1.5">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Nhắn nhanh..."
              className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer active:scale-95"
            >
              Gửi
            </button>
          </form>
          <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
            {notes.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-1">
                Chưa có lời nhắn nào.
              </p>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800">{n.content}</p>
                    <p className="text-[10px] text-slate-400">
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
        </section>
      </div>
    </div>
  );
}
