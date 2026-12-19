import { getMemberMeta } from '../../familyMembers';
import { EVENT_CATS, formatGroupDate } from './calendarConstants';

export default function AgendaWeekSection({
  viewMode,
  regularEvents,
  filterCat,
  setFilterCat,
  weekDays,
  todayStr,
  tomorrowStr,
  selectedDate,
  setSelectedDate,
  shiftWeek,
  goToday,
  setShowForm,
  onDelete,
}) {
  const filteredEvents =
    filterCat === 'all'
      ? regularEvents
      : regularEvents.filter((ev) => ev.category === filterCat);

  const eventsByDate = filteredEvents.reduce((acc, ev) => {
    const key = ev.event_date?.slice(0, 10);
    if (!key) return acc;
    if (!acc[key]) acc[key] = [];
    acc[key].push(ev);
    return acc;
  }, {});

  const upcomingDates = Object.keys(eventsByDate)
    .filter((d) => d >= todayStr)
    .sort();
  const pastDates = Object.keys(eventsByDate)
    .filter((d) => d < todayStr)
    .sort()
    .reverse()
    .slice(0, 3);
  const selectedDayEvents = eventsByDate[selectedDate] || [];

  return (
    <div className="space-y-5">
      {/* Bộ lọc danh mục */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterCat('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
            filterCat === 'all'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Tất cả ({regularEvents.length})
        </button>
        {Object.entries(EVENT_CATS).map(([k, v]) => (
          <button
            key={k}
            onClick={() => setFilterCat(k)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              filterCat === k
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {v.icon} {v.label}
          </button>
        ))}
      </div>

      {/* Chế độ Theo tuần */}
      {viewMode === 'week' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-4 md:p-5 shadow-sm border border-slate-200/70 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold text-slate-800 text-base">
                Tuần {weekDays[0].dayNum}/{weekDays[0].monthNum} – {weekDays[6].dayNum}/
                {weekDays[6].monthNum}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={goToday}
                  className="text-xs font-bold px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 cursor-pointer"
                >
                  Hôm nay
                </button>
                <button
                  onClick={() => shiftWeek(-7)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  ‹
                </button>
                <button
                  onClick={() => shiftWeek(7)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 md:gap-2">
              {weekDays.map((wd) => {
                const isToday = wd.dateStr === todayStr;
                const isSelected = wd.dateStr === selectedDate;
                const dayEvs = eventsByDate[wd.dateStr] || [];
                return (
                  <button
                    key={wd.dateStr}
                    onClick={() => setSelectedDate(wd.dateStr)}
                    className={`rounded-2xl py-2.5 md:py-3 flex flex-col items-center gap-1 border transition cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-blue-600 shadow-md'
                        : isToday
                        ? 'bg-sky-50 text-sky-700 border-sky-300'
                        : 'bg-slate-50/70 text-slate-700 border-slate-100 hover:border-sky-200'
                    }`}
                  >
                    <span
                      className={`text-[11px] font-bold ${
                        isSelected ? 'text-sky-100' : 'text-slate-400'
                      }`}
                    >
                      {wd.weekday}
                    </span>
                    <span className="text-base md:text-lg font-extrabold leading-none">
                      {wd.dayNum}
                    </span>
                    <div className="flex items-center gap-0.5 h-2">
                      {dayEvs.slice(0, 3).map((ev) => {
                        const cat = EVENT_CATS[ev.category] || EVENT_CATS.viec_chung;
                        return (
                          <span
                            key={ev.id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-white' : cat.dot
                            }`}
                          />
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 md:p-5 shadow-sm border border-slate-200/70 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-base capitalize">
                {formatGroupDate(selectedDate, todayStr, tomorrowStr)}
              </h3>
              <button
                onClick={() => setShowForm(true)}
                className="text-xs font-bold text-sky-600 hover:underline cursor-pointer"
              >
                + Thêm lưu ý cho ngày này
              </button>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="rounded-2xl py-8 text-center bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-sm">
                Ngày này chưa có sự kiện hay lưu ý nào.
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedDayEvents.map((ev) => (
                  <EventRow key={ev.id} ev={ev} onDelete={onDelete} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chế độ Sắp tới (Agenda) */}
      {viewMode === 'agenda' && (
        <div className="space-y-5">
          {upcomingDates.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-dashed border-slate-200 space-y-2">
              <div className="text-4xl">🗓️</div>
              <p className="text-slate-500 font-semibold text-sm">
                Chưa có sự kiện hay lưu ý nào sắp tới.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="text-xs font-bold text-sky-600 hover:underline cursor-pointer"
              >
                + Thêm lưu ý đầu tiên
              </button>
            </div>
          ) : (
            upcomingDates.map((dateStr) => {
              const isToday = dateStr === todayStr;
              return (
                <section key={dateStr} className="space-y-2.5">
                  <div className="flex items-center gap-2.5 px-1">
                    <span
                      className={`text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full ${
                        isToday
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {formatGroupDate(dateStr, todayStr, tomorrowStr)}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {dateStr.split('-').reverse().join('/')}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {eventsByDate[dateStr].map((ev) => (
                      <EventRow key={ev.id} ev={ev} onDelete={onDelete} />
                    ))}
                  </div>
                </section>
              );
            })
          )}

          {pastDates.length > 0 && (
            <section className="pt-4 border-t border-slate-200/70 space-y-2.5 opacity-75">
              <div className="text-xs font-extrabold text-slate-400 uppercase tracking-wider px-1">
                Vừa qua
              </div>
              {pastDates.map((dateStr) =>
                eventsByDate[dateStr].map((ev) => (
                  <EventRow key={ev.id} ev={ev} onDelete={onDelete} showDate />
                ))
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function EventRow({ ev, onDelete, showDate = false }) {
  const cat = EVENT_CATS[ev.category] || EVENT_CATS.viec_chung;
  const member = getMemberMeta(ev.member_name);
  return (
    <div className="bg-white rounded-3xl p-4 border border-slate-200/70 shadow-sm hover:shadow-md transition flex items-stretch gap-3.5">
      <div className={`w-1.5 rounded-full shrink-0 ${cat.bar}`} />

      <div className="w-16 shrink-0 flex flex-col justify-center">
        <div className="text-sm font-extrabold text-slate-800">
          {ev.start_time || 'Cả ngày'}
        </div>
        {showDate && (
          <div className="text-[11px] text-slate-400 font-medium">
            {ev.event_date?.slice(8, 10)}/{ev.event_date?.slice(5, 7)}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className="font-bold text-slate-800 text-sm md:text-base truncate">
          {ev.title}
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
          <span className={`px-2.5 py-0.5 rounded-full font-bold border ${cat.badge}`}>
            {cat.icon} {cat.label}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full font-bold border ${member.badge}`}>
            {member.icon} {ev.member_name || 'Cả nhà'}
          </span>
        </div>
        {ev.note && <p className="text-xs text-slate-500 mt-1.5">{ev.note}</p>}
      </div>

      <div className="flex items-center">
        <button
          onClick={() => onDelete(ev.id)}
          className="text-xs text-slate-400 hover:text-red-500 font-bold px-2.5 py-1.5 rounded-xl hover:bg-red-50 transition cursor-pointer"
        >
          Xóa
        </button>
      </div>
    </div>
  );
}