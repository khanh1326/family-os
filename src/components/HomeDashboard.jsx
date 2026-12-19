import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

function getDaysLeft(dateStr) {
  if (!dateStr) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const target = new Date(y, m - 1, d);
  return Math.round((target - now) / (1000 * 60 * 60 * 24));
}

export default function HomeDashboard({ currentUser, onNavigate }) {
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [nextEvent, setNextEvent] = useState(null);
  const [stats, setStats] = useState({
    events: 0,
    choresDone: 0,
    choresTotal: 0,
    hwDone: 0,
    hwTotal: 0,
    thu: 0,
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

    if (notesRes.data) {
      const normalNotes = [];
      notesRes.data.forEach((n) => {
        const text = String(n.content || '');
        if (text.startsWith('[CHORE]')) {
          try {
            const payload = JSON.parse(text.replace('[CHORE]', ''));
            choresTotal += 1;
            if (payload.done) choresDone += 1;
          } catch {
            // bỏ qua nếu lỗi parse
          }
        } else if (text.startsWith('[HW]')) {
          try {
            const payload = JSON.parse(text.replace('[HW]', ''));
            hwTotal += 1;
            if (payload.done) hwDone += 1;
          } catch {
            // bỏ qua nếu lỗi parse
          }
        } else {
          normalNotes.push(n);
        }
      });
      setNotes(normalNotes.slice(0, 10));
    }

    const evList = eventsRes.data || [];
    setNextEvent(evList[0] || null);

    let thu = 0;
    let chi = 0;
    if (financeRes.data) {
      financeRes.data.forEach((t) => {
        if (t.type === 'thu') thu += Number(t.amount) || 0;
        else chi += Number(t.amount) || 0;
      });
    }

    setStats({
      events: evList.length,
      choresDone,
      choresTotal,
      hwDone,
      hwTotal,
      thu,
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

  const todayLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const chorePercent =
    stats.choresTotal > 0
      ? Math.round((stats.choresDone / stats.choresTotal) * 100)
      : 0;
  const choresPending = stats.choresTotal - stats.choresDone;
  const hwPending = stats.hwTotal - stats.hwDone;

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (chorePercent / 100) * circumference;

  const daysLeft = nextEvent ? getDaysLeft(nextEvent.event_date) : null;

  const MODULES = [
    {
      id: 'calendar',
      num: '01',
      title: 'Lịch sinh hoạt & Học tập',
      desc: 'TKB cố định, giao bài tập về nhà và lịch sự kiện gia đình.',
      badge: `${stats.events} sự kiện • ${hwPending} bài tập chưa làm`,
      icon: '📅',
      iconBg: 'from-sky-400 to-blue-600',
      badgeColor: hwPending > 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-sky-50 text-sky-700',
      borderHover: 'hover:border-sky-300',
    },
    {
      id: 'chores',
      num: '02',
      title: 'Phân công công việc',
      desc: 'Giao việc nhà, người thực hiện, chấm điểm thưởng và theo dõi hoàn thành.',
      badge: `${choresPending} việc chưa xong`,
      icon: '✅',
      iconBg: 'from-amber-400 to-orange-500',
      badgeColor: 'bg-amber-50 text-amber-700',
      borderHover: 'hover:border-amber-300',
    },
    {
      id: 'finance',
      num: '03',
      title: 'Quản lý thu chi',
      desc: 'Thu nhập, chi tiêu, biểu đồ phân bổ chi phí và báo cáo tháng.',
      badge: `Chi: ${stats.chi.toLocaleString('vi-VN')} đ`,
      icon: '💰',
      iconBg: 'from-emerald-400 to-teal-600',
      badgeColor: 'bg-emerald-50 text-emerald-700',
      borderHover: 'hover:border-emerald-300',
    },
    {
      id: 'diary',
      num: '04',
      title: 'Nhật ký gia đình',
      desc: 'Lưu ảnh, câu chuyện, sự kiện và những kỷ niệm đáng nhớ của cả nhà.',
      badge: `${stats.memories} kỷ niệm`,
      icon: '📸',
      iconBg: 'from-pink-400 to-rose-500',
      badgeColor: 'bg-rose-50 text-rose-700',
      borderHover: 'hover:border-rose-300',
    },
    {
      id: 'shopping',
      num: '05',
      title: 'Quản lý mua sắm',
      desc: 'Danh sách cần mua, người mua, giá dự kiến và tình trạng đã mua.',
      badge: `${stats.shoppingPending} món cần mua`,
      icon: '🛒',
      iconBg: 'from-violet-400 to-purple-600',
      badgeColor: 'bg-violet-50 text-violet-700',
      borderHover: 'hover:border-violet-300',
    },
    {
      id: 'home',
      num: '06',
      title: 'Nhắc nhở & Thông báo',
      desc: 'Gửi lời nhắn nhanh, nhắc việc quan trọng cho tất cả thành viên.',
      badge: `${notes.length} lời nhắn`,
      icon: '🔔',
      iconBg: 'from-indigo-400 to-blue-700',
      badgeColor: 'bg-indigo-50 text-indigo-700',
      borderHover: 'hover:border-indigo-300',
      isScrollTarget: true,
    },
  ];

  return (
    <div className="w-full p-3 md:p-5 space-y-6">
      {/* Banner chào mừng + Vòng tròn tiến độ việc nhà + Đếm ngược sự kiện */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 rounded-3xl p-6 md:p-7 text-white shadow-lg shadow-blue-200/60">
        <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -left-6 -bottom-10 w-36 h-36 rounded-full bg-sky-300/20 blur-2xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-blue-100 text-xs font-semibold uppercase tracking-wider capitalize">
              {todayLabel}
            </p>
            <h2 className="text-2xl md:text-3xl font-extrabold mt-1">
              Chào {currentUser || 'cả nhà'}! 👋
            </h2>
            <p className="text-blue-100 text-sm mt-1.5">
              Chạm vào bất kỳ phân hệ nào bên dưới để quản lý ngôi nhà số của bạn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Widget Vòng tròn tiến độ việc nhà */}
            <button
              onClick={() => onNavigate('chores')}
              className="flex items-center gap-3 bg-white/15 hover:bg-white/20 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-2.5 transition cursor-pointer"
            >
              <div className="relative w-14 h-14 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="none"
                    stroke="#fde047"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-xs font-extrabold">{chorePercent}%</span>
              </div>
              <div className="text-left">
                <div className="text-[11px] text-blue-100 font-medium">Việc nhà</div>
                <div className="text-sm font-extrabold">
                  {stats.choresDone}/{stats.choresTotal} xong
                </div>
              </div>
            </button>

            {/* Widget Bài tập về nhà */}
            <button
              onClick={() => onNavigate('calendar')}
              className="bg-white/15 hover:bg-white/20 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3 text-left transition cursor-pointer"
            >
              <div className="text-[11px] text-blue-100 font-medium">📝 Bài tập</div>
              <div className="text-sm font-extrabold mt-0.5">
                {hwPending} chưa xong
              </div>
              <div className="text-[11px] text-blue-100 mt-0.5">
                {stats.hwDone}/{stats.hwTotal} hoàn thành
              </div>
            </button>

            {/* Widget Đếm ngược sự kiện gần nhất */}
            {nextEvent && (
              <button
                onClick={() => onNavigate('calendar')}
                className="bg-white/15 hover:bg-white/20 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3 text-left transition cursor-pointer max-w-[230px]"
              >
                <div className="text-[11px] text-amber-200 font-bold uppercase tracking-wide">
                  {daysLeft === 0
                    ? '🔥 Hôm nay'
                    : daysLeft === 1
                    ? '⏰ Ngày mai'
                    : `⏳ Còn ${daysLeft} ngày`}
                </div>
                <div className="text-sm font-extrabold truncate mt-0.5">
                  {nextEvent.title}
                </div>
                <div className="text-[11px] text-blue-100 mt-0.5">
                  {nextEvent.event_date?.slice(8, 10)}/{nextEvent.event_date?.slice(5, 7)}
                  {nextEvent.start_time ? ` • ${nextEvent.start_time}` : ''}
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Lưới 6 thẻ phân hệ */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MODULES.map((m) => (
          <button
            key={m.num}
            onClick={() => {
              if (m.isScrollTarget) {
                document
                  .getElementById('family-notes-section')
                  ?.scrollIntoView({ behavior: 'smooth' });
              } else {
                onNavigate(m.id);
              }
            }}
            className={`group bg-white rounded-3xl p-4 border border-slate-200/70 shadow-sm hover:shadow-md transition-all duration-200 flex items-start gap-4 text-left cursor-pointer active:scale-[0.98] ${m.borderHover}`}
          >
            <div
              className={`w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br ${m.iconBg} flex items-center justify-center text-3xl shadow-md group-hover:scale-105 transition-transform duration-200`}
            >
              {m.icon}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-slate-800 text-base truncate">
                  {m.num}. {m.title}
                </h3>
                <span className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition text-lg leading-none">
                  ›
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                {m.desc}
              </p>
              <div className="mt-2.5">
                <span
                  className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-full ${m.badgeColor}`}
                >
                  {m.badge}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Khu vực Thông báo cho cả nhà */}
      <section
        id="family-notes-section"
        className="bg-white rounded-3xl p-5 border border-slate-200/70 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-lg">
            📢
          </span>
          <div>
            <h3 className="font-extrabold text-slate-800 text-base leading-tight">
              Thông báo cho cả nhà
            </h3>
            <p className="text-[11px] text-slate-400">
              Chỉ hiển thị lời nhắn chung (đã lọc riêng việc nhà & bài tập)
            </p>
          </div>
        </div>

        <form onSubmit={addNote} className="flex gap-2">
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Nhắn nhanh cho cả nhà (VD: Tối nay ăn lẩu nhé!)..."
            className="flex-1 px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
          <button
            type="submit"
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white text-sm font-bold px-5 py-2.5 rounded-2xl shadow-sm cursor-pointer active:scale-95 transition"
          >
            Gửi
          </button>
        </form>

        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {notes.length === 0 ? (
            <div className="text-center py-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-sm">
              Chưa có lời nhắn nào. Gửi lời nhắn đầu tiên cho cả nhà nhé!
            </div>
          ) : (
            notes.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50/50 border border-amber-100"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{n.content}</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    👤 {n.author_name || 'Thành viên'} •{' '}
                    {new Date(n.created_at).toLocaleDateString('vi-VN')}
                  </p>
                </div>
                <button
                  onClick={() => deleteNote(n.id)}
                  className="text-xs text-slate-400 hover:text-red-500 font-medium cursor-pointer"
                >
                  Xóa
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}