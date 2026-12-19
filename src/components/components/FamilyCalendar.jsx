import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const EVENT_CATS = {
  hoc_tap: {
    label: 'Học tập',
    icon: '📚',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
    dot: 'bg-indigo-500',
  },
  lam_viec: {
    label: 'Làm việc',
    icon: '💼',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
  },
  sinh_nhat: {
    label: 'Sinh nhật / Kỷ niệm',
    icon: '🎂',
    badge: 'bg-pink-50 text-pink-700 border-pink-200/70',
    dot: 'bg-pink-500',
  },
  du_lich: {
    label: 'Du lịch / Họp mặt',
    icon: '✈️',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    dot: 'bg-emerald-500',
  },
  viec_chung: {
    label: 'Việc chung',
    icon: '🏡',
    badge: 'bg-sky-50 text-sky-700 border-sky-200/70',
    dot: 'bg-sky-500',
  },
};

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function toDateStr(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export default function FamilyCalendar({ currentUser }) {
  const today = new Date();
  const todayStr = toDateStr(today.getFullYear(), today.getMonth(), today.getDate());

  const [events, setEvents] = useState([]);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('viec_chung');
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
    if (!title.trim() || !selectedDate) return;
    const { error } = await supabase.from('family_events').insert([
      {
        title: title.trim(),
        category,
        event_date: selectedDate,
        start_time: startTime || null,
        member_name: memberName || 'Cả nhà',
        note: note.trim() || null,
      },
    ]);
    if (!error) {
      setTitle('');
      setStartTime('');
      setNote('');
      setShowForm(false);
      fetchEvents();
    }
  }

  async function deleteEvent(id) {
    await supabase.from('family_events').delete().eq('id', id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToday() {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDate(todayStr);
  }

  const firstDay = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;

  const calendarCells = [];
  for (let i = 0; i < startOffset; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);

  const eventsByDate = events.reduce((acc, ev) => {
    const key = ev.event_date?.slice(0, 10);
    if (!key) return acc;
    if (!acc[key]) acc[key] = [];
    acc[key].push(ev);
    return acc;
  }, {});

  const selectedEvents = eventsByDate[selectedDate] || [];
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthEventCount = events.filter((ev) => ev.event_date?.startsWith(monthPrefix)).length;

  const [selY, selM, selD] = selectedDate.split('-');
  const selectedLabel = new Date(Number(selY), Number(selM) - 1, Number(selD)).toLocaleDateString(
    'vi-VN',
    { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }
  );

  return (
    <div className="w-full p-3 md:p-5 space-y-5">
      {/* Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 rounded-3xl p-5 md:p-6 text-white shadow-lg shadow-sky-200/60">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/15 blur-2xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shadow-inner">
              📅
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold tracking-tight">
                Lịch sinh hoạt gia đình
              </h2>
              <p className="text-sky-100 text-xs md:text-sm mt-0.5">
                Chạm vào từng ngày trên lịch để xem chi tiết & thêm sự kiện mới
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-white/20 backdrop-blur-md rounded-2xl px-4 py-2 text-center border border-white/15">
              <div className="text-xl font-extrabold leading-none">{monthEventCount}</div>
              <div className="text-[10px] text-sky-100 mt-1 font-medium">sự kiện tháng này</div>
            </div>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="bg-white text-blue-700 hover:bg-sky-50 font-bold text-xs md:text-sm px-4 py-3 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
            >
              {showForm ? '✕ Đóng form' : '+ Thêm sự kiện'}
            </button>
          </div>
        </div>
      </div>

      {/* Bố cục chính 2 cột full màn hình */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 xl:col-span-9 bg-white rounded-3xl p-4 md:p-6 shadow-sm border border-slate-200/70 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <h3 className="text-lg md:text-xl font-extrabold text-slate-800">
              Tháng {viewMonth + 1}, {viewYear}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                onClick={goToday}
                className="text-xs font-bold px-3 py-2 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 cursor-pointer transition"
              >
                Hôm nay
              </button>
              <button
                onClick={prevMonth}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-lg flex items-center justify-center cursor-pointer transition"
                aria-label="Tháng trước"
              >
                ‹
              </button>
              <button
                onClick={nextMonth}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-lg flex items-center justify-center cursor-pointer transition"
                aria-label="Tháng sau"
              >
                ›
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS.map((day, idx) => (
              <div
                key={day}
                className={`text-xs font-extrabold py-1.5 rounded-xl ${
                  idx === 6
                    ? 'text-rose-500 bg-rose-50/70'
                    : idx === 5
                    ? 'text-sky-600 bg-sky-50/60'
                    : 'text-slate-500'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 md:gap-2">
            {calendarCells.map((day, idx) => {
              if (!day) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="h-16 md:h-28 lg:h-32 rounded-2xl bg-slate-50/60 border border-dashed border-slate-100"
                  />
                );
              }
              const dateStr = toDateStr(viewYear, viewMonth, day);
              const dayEvents = eventsByDate[dateStr] || [];
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const isSaturday = idx % 7 === 5;
              const isSunday = idx % 7 === 6;

              return (
                <button
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`h-16 md:h-28 lg:h-32 rounded-2xl p-1.5 md:p-2 flex flex-col items-center md:items-start justify-start border transition-all duration-150 cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-200 shadow-sm'
                      : isToday
                      ? 'bg-blue-50/60 border-blue-300'
                      : isSunday
                      ? 'bg-rose-50/25 border-slate-100 hover:border-rose-200'
                      : isSaturday
                      ? 'bg-sky-50/25 border-slate-100 hover:border-sky-200'
                      : 'bg-white border-slate-100 hover:border-sky-200 hover:bg-slate-50/80'
                  }`}
                >
                  <div className="w-full flex items-center justify-center md:justify-between">
                    <span
                      className={`w-6 h-6 md:w-7 md:h-7 rounded-full text-xs font-extrabold flex items-center justify-center ${
                        isToday
                          ? 'bg-sky-600 text-white shadow-sm'
                          : isSunday
                          ? 'text-rose-500'
                          : isSaturday
                          ? 'text-sky-600'
                          : 'text-slate-700'
                      }`}
                    >
                      {day}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="hidden md:inline-block text-[10px] font-bold text-slate-400">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  {dayEvents.length > 0 && (
                    <>
                      <div className="mt-1.5 flex md:hidden items-center justify-center gap-1 flex-wrap">
                        {dayEvents.slice(0, 3).map((ev) => {
                          const cat = EVENT_CATS[ev.category] || EVENT_CATS.viec_chung;
                          return (
                            <span
                              key={ev.id}
                              className={`w-1.5 h-1.5 rounded-full ${cat.dot}`}
                            />
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <span className="text-[9px] font-bold text-slate-400">+</span>
                        )}
                      </div>

                      <div className="hidden md:flex flex-col w-full gap-1 mt-1.5">
                        {dayEvents.slice(0, 3).map((ev) => {
                          const cat = EVENT_CATS[ev.category] || EVENT_CATS.viec_chung;
                          return (
                            <div
                              key={ev.id}
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-lg border truncate text-left ${cat.badge}`}
                            >
                              {cat.icon} {ev.title}
                            </div>
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <div className="text-[10px] text-slate-400 font-bold text-left px-1">
                            +{dayEvents.length - 3} khác
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-2">
            {Object.entries(EVENT_CATS).map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <span className={`w-2.5 h-2.5 rounded-full ${v.dot}`} />
                <span>{v.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Cột phải: Chi tiết ngày & Form thêm */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-6">
          {showForm && (
            <form
              onSubmit={handleAdd}
              className="bg-white rounded-3xl p-4 shadow-md border border-sky-200 space-y-3"
            >
              <div className="text-xs font-extrabold text-sky-700 uppercase tracking-wide">
                Thêm vào ngày {selectedDate.split('-').reverse().join('/')}
              </div>
              <input
                type="text"
                placeholder="Tên sự kiện..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                autoFocus
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 focus:bg-white"
                >
                  {Object.entries(EVENT_CATS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.icon} {v.label}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 focus:bg-white"
                />
              </div>
              <input
                type="text"
                placeholder="Người tham gia (mặc định: Cả nhà)"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white"
              />
              <input
                type="text"
                placeholder="Ghi chú thêm..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white"
              />
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white font-bold py-2.5 rounded-2xl text-sm shadow-sm cursor-pointer active:scale-[0.99] transition"
              >
                Lưu sự kiện
              </button>
            </form>
          )}

          <div className="bg-white rounded-3xl p-4 md:p-5 shadow-sm border border-slate-200/70 space-y-3.5">
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div>
                <div className="text-[11px] font-bold text-sky-600 uppercase tracking-wide">
                  Ngày đang chọn
                </div>
                <h3 className="font-extrabold text-slate-800 text-base capitalize mt-0.5">
                  {selectedLabel}
                </h3>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 shrink-0">
                {selectedEvents.length} việc
              </span>
            </div>

            {selectedEvents.length === 0 ? (
              <div className="rounded-2xl py-8 px-4 text-center bg-slate-50 border border-dashed border-slate-200 space-y-2">
                <div className="text-3xl">🗓️</div>
                <p className="text-sm font-semibold text-slate-500">
                  Ngày này đang trống
                </p>
                <button
                  onClick={() => setShowForm(true)}
                  className="text-xs font-bold text-sky-600 hover:underline cursor-pointer"
                >
                  + Thêm sự kiện đầu tiên
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {selectedEvents.map((ev) => {
                  const cat = EVENT_CATS[ev.category] || EVENT_CATS.viec_chung;
                  return (
                    <div
                      key={ev.id}
                      className="rounded-2xl p-3.5 border border-slate-200/70 bg-slate-50/70 hover:bg-white hover:shadow-sm transition flex items-start justify-between gap-2.5"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="font-bold text-slate-800 text-sm leading-snug">
                          {ev.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold border ${cat.badge}`}
                          >
                            {cat.icon} {cat.label}
                          </span>
                          {ev.start_time && (
                            <span className="text-slate-500 font-semibold">
                              🕒 {ev.start_time}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          👤 {ev.member_name || 'Cả nhà'}
                        </div>
                        {ev.note && (
                          <p className="text-xs text-slate-600 bg-white px-2.5 py-1.5 rounded-xl border border-slate-100">
                            {ev.note}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => deleteEvent(ev.id)}
                        className="text-[11px] text-slate-400 hover:text-red-500 font-bold px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer shrink-0"
                      >
                        Xóa
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}