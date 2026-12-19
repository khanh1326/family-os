import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { getMemberMeta } from '../familyMembers';
import {
  EVENT_CATS,
  MEMBER_OPTIONS,
  WEEKDAY_SHORT,
  getMonday,
  getTodayTkbKey,
  toDateStr,
} from './calendar/calendarConstants';
import TkbSection from './calendar/TkbSection';
import AgendaWeekSection from './calendar/AgendaWeekSection';
import HomeworkSection from './calendar/HomeworkSection';

export default function FamilyCalendar({ currentUser }) {
  const today = new Date();
  const todayStr = toDateStr(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowStr = toDateStr(tomorrow);
  const todayTkbKey = getTodayTkbKey();

  const [events, setEvents] = useState([]);
  const [viewMode, setViewMode] = useState('tkb'); // 'tkb' | 'homework' | 'agenda' | 'week'
  const [filterCat, setFilterCat] = useState('all');
  const [weekStart, setWeekStart] = useState(() => getMonday(today));
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Form sự kiện / lưu ý theo ngày
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('hoc_tap');
  const [startTime, setStartTime] = useState('');
  const [memberName, setMemberName] = useState(currentUser || 'Cả nhà');
  const [note, setNote] = useState('');

  // TKB
  const [selectedKid, setSelectedKid] = useState('Tiger');
  const [showTkbForm, setShowTkbForm] = useState(false);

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

  async function handleAddTkbBulk(rows) {
    const { error } = await supabase.from('family_events').insert(rows);
    if (!error) {
      fetchEvents();
      return true;
    }
    return false;
  }

  async function handleUpdateTkb(id, updatedRow) {
    const { error } = await supabase
      .from('family_events')
      .update(updatedRow)
      .eq('id', id);
    if (!error) {
      fetchEvents();
      return true;
    }
    return false;
  }

  async function deleteEvent(id) {
    await supabase.from('family_events').delete().eq('id', id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  function shiftWeek(days) {
    const next = new Date(weekStart);
    next.setDate(next.getDate() + days);
    setWeekStart(next);
  }

  function goToday() {
    setWeekStart(getMonday(today));
    setSelectedDate(todayStr);
  }

  const regularEvents = events.filter((ev) => ev.category !== 'tkb');
  const allKidTkbRows = events
    .filter((ev) => ev.category === 'tkb' && ev.member_name === selectedKid)
    .map((ev) => {
      let meta = { day: '2', session: 'Sáng', type: 'chinh', text: '' };
      try {
        meta = { ...meta, ...JSON.parse(ev.note || '{}') };
      } catch {
        meta.text = ev.note || '';
      }
      return { ...ev, ...meta };
    });

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return {
      dateStr: toDateStr(d),
      dayNum: d.getDate(),
      monthNum: d.getMonth() + 1,
      weekday: WEEKDAY_SHORT[i],
    };
  });

  const upcomingCount = regularEvents.filter((ev) => (ev.event_date || '') >= todayStr).length;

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
                Lịch sinh hoạt & Học tập
              </h2>
              <p className="text-sky-100 text-xs md:text-sm mt-0.5">
                {upcomingCount} lưu ý sắp tới • Thời khóa biểu & bài tập cho Tiger & Ken
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Chuyển 4 chế độ xem */}
            <div className="bg-white/20 backdrop-blur-md p-1 rounded-2xl flex flex-wrap gap-1 border border-white/15">
              <button
                onClick={() => setViewMode('tkb')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  viewMode === 'tkb'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                📚 Thời khóa biểu
              </button>
              <button
                onClick={() => setViewMode('homework')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  viewMode === 'homework'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                📝 Bài tập
              </button>
              <button
                onClick={() => setViewMode('agenda')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  viewMode === 'agenda'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                Sắp tới
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  viewMode === 'week'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                Theo tuần
              </button>
            </div>

            {viewMode === 'tkb' && (
              <button
                onClick={() => setShowTkbForm((v) => !v)}
                className="bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
              >
                {showTkbForm ? '✕ Đóng' : '+ Thêm lịch học'}
              </button>
            )}

            {(viewMode === 'agenda' || viewMode === 'week') && (
              <button
                onClick={() => setShowForm((v) => !v)}
                className="bg-white text-blue-700 hover:bg-sky-50 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
              >
                {showForm ? '✕ Đóng' : '+ Thêm lưu ý'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Form thêm sự kiện / lưu ý ngày */}
      {showForm && (viewMode === 'agenda' || viewMode === 'week') && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 md:p-5 shadow-md border border-sky-200 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-sky-700 uppercase tracking-wide">
              + Thêm sự kiện / lưu ý học tập theo ngày
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl bg-sky-50 text-sky-800 border border-sky-200"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              placeholder="Nội dung (VD: Ken kiểm tra Toán, Tiger nộp bài Anh...)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-6 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              autoFocus
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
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
              className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 mr-1">Của ai:</span>
            {MEMBER_OPTIONS.map((name) => {
              const meta = getMemberMeta(name);
              const active = memberName === name;
              return (
                <button
                  type="button"
                  key={name}
                  onClick={() => setMemberName(name)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {meta.icon} {name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Ghi chú thêm (mang theo sách gì, địa điểm, dặn dò...)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            />
            <button
              type="submit"
              className="bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white font-bold px-6 py-2.5 rounded-2xl text-sm shadow-sm cursor-pointer active:scale-[0.99] transition"
            >
              Lưu lịch
            </button>
          </div>
        </form>
      )}

      {viewMode === 'tkb' ? (
        <TkbSection
          selectedKid={selectedKid}
          setSelectedKid={setSelectedKid}
          allKidTkbRows={allKidTkbRows}
          todayTkbKey={todayTkbKey}
          showTkbForm={showTkbForm}
          setShowTkbForm={setShowTkbForm}
          onAddTkbBulk={handleAddTkbBulk}
          onUpdateTkb={handleUpdateTkb}
          onDelete={deleteEvent}
        />
      ) : viewMode === 'homework' ? (
        <HomeworkSection currentUser={currentUser} />
      ) : (
        <AgendaWeekSection
          viewMode={viewMode}
          regularEvents={regularEvents}
          filterCat={filterCat}
          setFilterCat={setFilterCat}
          weekDays={weekDays}
          todayStr={todayStr}
          tomorrowStr={tomorrowStr}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          shiftWeek={shiftWeek}
          goToday={goToday}
          setShowForm={setShowForm}
          onDelete={deleteEvent}
        />
      )}
    </div>
  );
}