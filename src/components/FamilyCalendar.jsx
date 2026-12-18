import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const EVENT_CATS = {
  hoc_tap: { label: 'Học tập', color: 'bg-indigo-100 text-indigo-700' },
  lam_viec: { label: 'Làm việc', color: 'bg-slate-200 text-slate-700' },
  sinh_nhat: { label: 'Sinh nhật / Kỷ niệm', color: 'bg-pink-100 text-pink-700' },
  du_lich: { label: 'Du lịch / Họp mặt', color: 'bg-emerald-100 text-emerald-700' },
  viec_chung: { label: 'Việc chung', color: 'bg-blue-100 text-blue-700' },
};

export default function FamilyCalendar({ currentUser }) {
  const [events, setEvents] = useState([]);
  const [filterCat, setFilterCat] = useState('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('viec_chung');
  const [eventDate, setEventDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [startTime, setStartTime] = useState('');
  const [memberName, setMemberName] = useState(currentUser || '');
  const [note, setNote] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  async function fetchEvents() {
    const { data } = await supabase
      .from('family_events')
      .select('*')
      .order('event_date', { ascending: true })
      .order('start_time', { ascending: true });
    if (data) setEvents(data);
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim() || !eventDate) return;
    const { error } = await supabase.from('family_events').insert([
      {
        title: title.trim(),
        category,
        event_date: eventDate,
        start_time: startTime || null,
        member_name: memberName || 'Cả nhà',
        note: note.trim() || null,
      },
    ]);
    if (!error) {
      setTitle('');
      setStartTime('');
      setNote('');
      fetchEvents();
    }
  }

  async function deleteEvent(id) {
    await supabase.from('family_events').delete().eq('id', id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  const filtered =
    filterCat === 'all'
      ? events
      : events.filter((ev) => ev.category === filterCat);

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-5">
      <h2 className="text-xl font-bold text-slate-800">
        📅 Lịch hoạt động gia đình
      </h2>

      {/* Form thêm sự kiện */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          placeholder="Tên sự kiện (VD: Sinh nhật mẹ, Họp phụ huynh...)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="sm:col-span-6 px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:col-span-3 px-2.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
        >
          {Object.entries(EVENT_CATS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
          className="sm:col-span-3 px-2.5 py-2 text-sm rounded-xl border border-slate-200"
        />
        <input
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          className="sm:col-span-3 px-2.5 py-2 text-sm rounded-xl border border-slate-200"
        />
        <input
          type="text"
          placeholder="Ai tham gia? (mặc định: Cả nhà)"
          value={memberName}
          onChange={(e) => setMemberName(e.target.value)}
          className="sm:col-span-4 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />
        <input
          type="text"
          placeholder="Ghi chú thêm..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="sm:col-span-5 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />
        <button
          type="submit"
          className="sm:col-span-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
        >
          + Thêm vào lịch gia đình
        </button>
      </form>

      {/* Bộ lọc danh mục */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterCat('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
            filterCat === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          Tất cả ({events.length})
        </button>
        {Object.entries(EVENT_CATS).map(([k, v]) => (
          <button
            key={k}
            onClick={() => setFilterCat(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
              filterCat === k
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Danh sách sự kiện */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-dashed border-slate-200 text-sm">
            Chưa có sự kiện nào trong mục này.
          </div>
        ) : (
          filtered.map((ev) => {
            const cat = EVENT_CATS[ev.category] || EVENT_CATS.viec_chung;
            return (
              <div
                key={ev.id}
                className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="bg-blue-50 text-blue-700 rounded-xl px-3 py-1.5 text-center min-w-[64px]">
                    <div className="text-sm font-bold">
                      {ev.event_date?.slice(8, 10)}/{ev.event_date?.slice(5, 7)}
                    </div>
                    <div className="text-[10px]">
                      {ev.event_date?.slice(0, 4)}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">{ev.title}</div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium ${cat.color}`}
                      >
                        {cat.label}
                      </span>
                      {ev.start_time && (
                        <span className="text-slate-500">🕒 {ev.start_time}</span>
                      )}
                      <span className="text-slate-500">
                        👤 {ev.member_name || 'Cả nhà'}
                      </span>
                    </div>
                    {ev.note && (
                      <p className="text-xs text-slate-500 mt-1">{ev.note}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => deleteEvent(ev.id)}
                  className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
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