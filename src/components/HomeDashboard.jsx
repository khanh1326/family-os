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

// Hệ số thưởng/phạt theo số sao đánh giá của Admin
function calcChorePoints(basePoints, rating) {
  const base = Number(basePoints) || 10;
  const r = Number(rating) || 0;
  if (r === 5) return Math.round(base * 1.2); // 5★: +20% thưởng
  if (r === 4) return base; // 4★: 100%
  if (r === 3) return Math.round(base * 0.75); // 3★: 75%
  if (r > 0 && r <= 2) return Math.round(base * 0.5); // 1-2★: 50%
  return base; // Chưa chấm sao: tạm tính 100%
}

// Component biểu đồ vòng tròn (Donut Chart) gradient sinh động bằng SVG thuần
function VividDonut({
  id,
  percent,
  displayText,
  gradStart,
  gradEnd,
  bgClass,
  textClass,
  icon,
  label,
  sub,
  onClick,
}) {
  const safePercent = Math.max(0, Math.min(100, percent || 0));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePercent / 100) * circumference;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col items-center justify-center rounded-3xl p-3.5 border border-white/80 shadow-sm hover:shadow-md transition-all duration-200 active:scale-[0.97] cursor-pointer ${bgClass}`}
    >
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90 drop-shadow-sm" viewBox="0 0 92 92">
          <defs>
            <linearGradient id={`grad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradStart} />
              <stop offset="100%" stopColor={gradEnd} />
            </linearGradient>
          </defs>
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="9"
          />
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke={`url(#grad-${id})`}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center leading-none">
          <span className="text-base mb-0.5 group-hover:scale-110 transition-transform">
            {icon}
          </span>
          <span className={`text-sm font-black ${textClass}`}>
            {displayText ?? `${safePercent}%`}
          </span>
        </div>
      </div>

      <div className="text-xs font-extrabold text-slate-800 mt-1.5">{label}</div>
      <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{sub}</div>
    </button>
  );
}

export default function HomeDashboard({ currentUser, onNavigate }) {
  const userIsAdmin = isAdmin(currentUser);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [pendingChores, setPendingChores] = useState([]);
  const [pendingHw, setPendingHw] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [stats, setStats] = useState({
    events: 0,
    choresDone: 0,
    choresTotal: 0,
    choresAvgProgress: 0,
    hwDone: 0,
    hwTotal: 0,
    chi: 0,
    shoppingPending: 0,
    shoppingTotal: 0,
    memories: 0,
  });

  useEffect(() => {
    loadDashboard();
  }, [currentUser]);

  async function loadDashboard() {
    const today = new Date().toISOString().split('T')[0];
    const firstDayOfMonth = today.slice(0, 7) + '-01';

    const [notesRes, eventsRes, shopPendingRes, shopAllRes, financeRes, memRes] =
      await Promise.all([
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
          .from('shopping_items')
          .select('id', { count: 'exact', head: true }),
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

    // Bảng cộng dồn điểm thưởng theo thành viên
    const scoreMap = {};
    const ensureScore = (name) => {
      if (!name || name === 'Cả nhà') return null;
      if (!scoreMap[name]) {
        scoreMap[name] = {
          name,
          points: 0,
          choresDone: 0,
          hwDone: 0,
          starSum: 0,
          starCount: 0,
        };
      }
      return scoreMap[name];
    };

    if (notesRes.data) {
      const normalNotes = [];
      notesRes.data.forEach((n) => {
        const text = String(n.content || '');
        if (text.startsWith('[CHORE]')) {
          try {
            const payload = JSON.parse(text.replace('[CHORE]', ''));
            const assignee =
              payload.assignee || payload.member || n.author_name || 'Cả nhà';

            // Cộng điểm vào bảng xếp hạng cho việc nhà đã hoàn thành
            if (payload.done && (userIsAdmin || assignee === currentUser)) {
              const entry = ensureScore(assignee);
              if (entry) {
                entry.points += calcChorePoints(payload.points, payload.rating);
                entry.choresDone += 1;
                if (Number(payload.rating) > 0) {
                  entry.starSum += Number(payload.rating);
                  entry.starCount += 1;
                }
              }
            }

            // Admin thấy tất cả. Tiger/Ken CHỈ thấy đúng việc giao cho chính mình.
            if (userIsAdmin || assignee === currentUser) {
              const prog =
                typeof payload.progress === 'number'
                  ? payload.progress
                  : payload.done
                  ? 100
                  : 0;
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

            // Cộng +10 điểm cho bài tập đã hoàn thành
            if (payload.done && (userIsAdmin || payload.kid === currentUser)) {
              const entry = ensureScore(payload.kid);
              if (entry) {
                entry.points += 10;
                entry.hwDone += 1;
              }
            }

            // Admin thấy tất cả. Tiger/Ken CHỈ thấy đúng bài tập của mình.
            if (userIsAdmin || payload.kid === currentUser) {
              hwTotal += 1;
              if (payload.done) hwDone += 1;
              else hwList.push({ id: n.id, ...payload });
            }
          } catch {
            // bỏ qua nếu lỗi parse
          }
        } else {
          normalNotes.push(n);
        }
      });
      setNotes(normalNotes.slice(0, 5));
    }

    const ranking = Object.values(scoreMap).sort((a, b) => b.points - a.points);
    setLeaderboard(ranking);

    hwList.sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    setPendingChores(choresList);
    setPendingHw(hwList);

    const allEvents = eventsRes.data || [];
    // Admin thấy tất cả. Tiger/Ken chỉ thấy lịch của mình hoặc lịch chung của "Cả nhà".
    const evList = userIsAdmin
      ? allEvents
      : allEvents.filter(
          (ev) =>
            !ev.member_name ||
            ev.member_name === 'Cả nhà' ||
            ev.member_name === currentUser
        );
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
      shoppingPending: shopPendingRes.count || 0,
      shoppingTotal: shopAllRes.count || 0,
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
  const choresPercent = stats.choresTotal
    ? Math.round((stats.choresDone / stats.choresTotal) * 100)
    : 0;
  const shoppingBought = Math.max(0, stats.shoppingTotal - stats.shoppingPending);
  const shoppingPercent = stats.shoppingTotal
    ? Math.round((shoppingBought / stats.shoppingTotal) * 100)
    : 100;

  const MEDALS = ['🥇', '🥈', '🥉', '🏅'];

  return (
    <div className="w-full p-2.5 md:p-5 space-y-3.5">
      {/* Banner chào sinh động */}
      <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 rounded-3xl px-5 py-3.5 text-white shadow-lg shadow-blue-200/60 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base md:text-xl font-black truncate tracking-tight">
            Chào {currentUser || 'cả nhà'}! ✨
          </h2>
          <p className="text-[11px] md:text-xs text-blue-50 mt-0.5 font-medium">
            {stats.events} lịch sắp tới • {hwPending} bài tập • {choresPending} việc nhà •{' '}
            {stats.shoppingPending} món cần mua
          </p>
        </div>
        <span className="shrink-0 text-[11px] font-extrabold bg-white/25 backdrop-blur-md px-3 py-1.5 rounded-full capitalize border border-white/20">
          {todayShort}
        </span>
      </div>

      {/* 4 BIỂU ĐỒ VÒNG TRÒN ĐA SẮC */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3.5">
        <VividDonut
          id="hw"
          percent={hwPercent}
          gradStart="#6366f1"
          gradEnd="#3b82f6"
          bgClass="bg-gradient-to-br from-indigo-50/90 to-blue-50/70"
          textClass="text-indigo-700"
          icon="📝"
          label="Bài tập"
          sub={`${stats.hwDone}/${stats.hwTotal} đã xong`}
          onClick={() => onNavigate('calendar')}
        />
        <VividDonut
          id="chores"
          percent={choresPercent}
          gradStart="#f59e0b"
          gradEnd="#f43f5e"
          bgClass="bg-gradient-to-br from-amber-50/90 to-orange-50/70"
          textClass="text-orange-600"
          icon="✅"
          label="Việc nhà"
          sub={`${stats.choresDone}/${stats.choresTotal} đã xong`}
          onClick={() => onNavigate('chores')}
        />
        <VividDonut
          id="progress"
          percent={stats.choresAvgProgress}
          gradStart="#10b981"
          gradEnd="#06b6d4"
          bgClass="bg-gradient-to-br from-emerald-50/90 to-teal-50/70"
          textClass="text-emerald-700"
          icon="⚡"
          label="Tiến độ TB"
          sub="Trung bình việc nhà"
          onClick={() => onNavigate('chores')}
        />
        <VividDonut
          id="shop"
          percent={shoppingPercent}
          displayText={`${stats.shoppingPending} món`}
          gradStart="#a855f7"
          gradEnd="#ec4899"
          bgClass="bg-gradient-to-br from-violet-50/90 to-pink-50/70"
          textClass="text-violet-700"
          icon="🛒"
          label="Mua sắm"
          sub={`${shoppingBought}/${stats.shoppingTotal} đã mua`}
          onClick={() => onNavigate('shopping')}
        />
      </section>

      {/* 🏆 BẢNG TỔNG ĐIỂM TÍCH LŨY & XẾP HẠNG */}
      <section className="bg-gradient-to-br from-amber-50 via-white to-orange-50/70 rounded-3xl p-3.5 md:p-4 border border-amber-200/80 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold text-slate-800 text-xs md:text-sm flex items-center gap-1.5">
            <span>🏆</span>
            <span>{userIsAdmin ? 'Bảng tổng điểm & xếp hạng cả nhà' : 'Điểm tích lũy của bạn'}</span>
          </h3>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
            5★ +20% • 4★ 100% • 3★ 75% • Bài tập +10đ
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-2">
            Chưa có điểm tích lũy. Hoàn thành việc nhà hoặc bài tập để nhận điểm nhé!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {leaderboard.map((m, idx) => {
              const meta = getMemberMeta(m.name);
              const avgStar = m.starCount ? (m.starSum / m.starCount).toFixed(1) : null;
              return (
                <div
                  key={m.name}
                  className="flex items-center justify-between gap-2 bg-white rounded-2xl px-3 py-2.5 border border-amber-100 shadow-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg leading-none">{userIsAdmin ? MEDALS[idx] || '⭐' : '⭐'}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-800 truncate">
                        {meta.icon} {m.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {m.choresDone} việc • {m.hwDone} bài
                        {avgStar ? ` • ${avgStar}★` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-black text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-xl">
                    {m.points}đ
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4 KHỐI THÔNG TIN QUAN TRỌNG */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* 1. Lịch & sự kiện sắp tới */}
        <section className="bg-white/95 rounded-3xl p-3.5 border border-slate-200/80 shadow-sm space-y-2">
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
            <p className="text-xs text-slate-400 text-center py-2">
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
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-sky-50/70 border border-sky-100"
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
        <section className="bg-white/95 rounded-3xl p-3.5 border border-slate-200/80 shadow-sm space-y-2">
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
            <p className="text-xs text-emerald-600 font-semibold text-center py-2">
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
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border ${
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
        <section className="bg-white/95 rounded-3xl p-3.5 border border-slate-200/80 shadow-sm space-y-2">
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
            <p className="text-xs text-emerald-600 font-semibold text-center py-2">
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
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-amber-50/70 border border-amber-100"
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
        <section className="bg-white/95 rounded-3xl p-3.5 border border-slate-200/80 shadow-sm space-y-2">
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
              className="flex-1 px-3 py-2 text-xs rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold px-3.5 py-2 rounded-2xl cursor-pointer active:scale-95 shadow-sm"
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
                  className="flex items-start justify-between gap-2 px-3 py-1.5 rounded-2xl bg-slate-50 border border-slate-100"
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
