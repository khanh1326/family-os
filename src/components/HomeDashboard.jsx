import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function HomeDashboard({ currentUser, onNavigate }) {
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [events, setEvents] = useState([]);
  const [pendingShop, setPendingShop] = useState(0);
  const [monthStats, setMonthStats] = useState({ thu: 0, chi: 0 });

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    const today = new Date().toISOString().split('T')[0];
    const firstDayOfMonth = today.slice(0, 7) + '-01';

    const [notesRes, eventsRes, shopRes, financeRes] = await Promise.all([
      supabase
        .from('family_notes')
        .select('*')
        .not('content', 'like', '[CHORE]%')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('family_events')
        .select('*')
        .gte('event_date', today)
        .order('event_date', { ascending: true })
        .limit(4),
      supabase
        .from('shopping_items')
        .select('id', { count: 'exact', head: true })
        .eq('is_bought', false),
      supabase
        .from('family_transactions')
        .select('type, amount')
        .gte('transaction_date', firstDayOfMonth),
    ]);

    if (notesRes.data) setNotes(notesRes.data);
    if (eventsRes.data) setEvents(eventsRes.data);
    setPendingShop(shopRes.count || 0);

    if (financeRes.data) {
      let thu = 0;
      let chi = 0;
      financeRes.data.forEach((t) => {
        if (t.type === 'thu') thu += Number(t.amount) || 0;
        else chi += Number(t.amount) || 0;
      });
      setMonthStats({ thu, chi });
    }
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

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      {/* Lời chào */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 text-white shadow-sm">
        <p className="text-blue-100 text-sm capitalize">{todayLabel}</p>
        <h2 className="text-2xl font-bold mt-1">
          Chào {currentUser || 'cả nhà'}! 👋
        </h2>
        <p className="text-blue-100 text-sm mt-1">
          Cùng xem tổng quan hoạt động của gia đình hôm nay nhé.
        </p>
      </div>

      {/* 3 thẻ thống kê nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => onNavigate('calendar')}
          className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-left hover:border-blue-300 transition cursor-pointer"
        >
          <div className="text-xs text-slate-400 font-medium">Lịch sắp tới</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">
            {events.length} sự kiện
          </div>
          <div className="text-xs text-blue-600 mt-2">Xem lịch gia đình →</div>
        </button>

        <button
          onClick={() => onNavigate('shopping')}
          className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-left hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="text-xs text-slate-400 font-medium">Cần mua sắm</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">
            {pendingShop} món
          </div>
          <div className="text-xs text-emerald-600 mt-2">Mở danh sách mua →</div>
        </button>

        <button
          onClick={() => onNavigate('finance')}
          className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-left hover:border-amber-300 transition cursor-pointer"
        >
          <div className="text-xs text-slate-400 font-medium">
            Chi tiêu tháng này
          </div>
          <div className="text-2xl font-bold text-rose-600 mt-1">
            {monthStats.chi.toLocaleString('vi-VN')} đ
          </div>
          <div className="text-xs text-slate-500 mt-2">
            Thu: {monthStats.thu.toLocaleString('vi-VN')} đ
          </div>
        </button>
      </div>

      {/* Lưới 2 cột: Lịch sắp tới & Thông báo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lịch sắp tới */}
        <section className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800">📅 Lịch sinh hoạt sắp tới</h3>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-xs text-blue-600 font-medium cursor-pointer"
            >
              Xem tất cả
            </button>
          </div>
          {events.length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center">
              Chưa có sự kiện nào sắp tới.
            </p>
          ) : (
            <div className="space-y-2.5">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="bg-blue-100 text-blue-700 rounded-xl px-2.5 py-1 text-center min-w-[54px]">
                    <div className="text-xs font-bold">
                      {ev.event_date?.slice(8, 10)}/{ev.event_date?.slice(5, 7)}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-slate-800 truncate">
                      {ev.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {ev.start_time ? `${ev.start_time} • ` : ''}
                      {ev.member_name || 'Cả nhà'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bảng thông báo */}
        <section className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-3">
          <h3 className="font-bold text-slate-800">📢 Thông báo cho cả nhà</h3>
          <form onSubmit={addNote} className="flex gap-2">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Nhắn nhanh cho gia đình..."
              className="flex-1 px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer"
            >
              Gửi
            </button>
          </form>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {notes.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">
                Chưa có lời nhắn nào.
              </p>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-2 p-3 rounded-xl bg-amber-50/70 border border-amber-100"
                >
                  <div>
                    <p className="text-sm text-slate-800">{n.content}</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      👤 {n.author_name || 'Thành viên'} •{' '}
                      {new Date(n.created_at).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteNote(n.id)}
                    className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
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
