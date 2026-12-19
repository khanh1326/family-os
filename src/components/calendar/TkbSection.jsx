import { useState } from 'react';
import { getMemberMeta } from '../../familyMembers';
import { KIDS, TKB_DAYS, TKB_SESSIONS, TKB_TYPES } from './calendarConstants';

const TYPE_ORDER = ['chinh', 'them', 'khac'];

export default function TkbSection({
  selectedKid,
  setSelectedKid,
  allKidTkbRows,
  todayTkbKey,
  showTkbForm,
  setShowTkbForm,
  onAddTkbBulk,
  onUpdateTkb,
  onDelete,
}) {
  const [editingId, setEditingId] = useState(null);
  const [mobileDay, setMobileDay] = useState(todayTkbKey || '2');
  const [tkbDaysSelected, setTkbDaysSelected] = useState([todayTkbKey || '2']);
  const [tkbSession, setTkbSession] = useState('Sáng');
  const [tkbType, setTkbType] = useState('chinh');
  const [tkbTime, setTkbTime] = useState('');
  const [tkbSubject, setTkbSubject] = useState('');
  const [tkbNote, setTkbNote] = useState('');

  const tkbCounts = {
    chinh: allKidTkbRows.filter((r) => (r.type || 'chinh') === 'chinh').length,
    them: allKidTkbRows.filter((r) => r.type === 'them').length,
    khac: allKidTkbRows.filter((r) => r.type === 'khac').length,
  };

  function resetForm() {
    setEditingId(null);
    setTkbSubject('');
    setTkbTime('');
    setTkbNote('');
    setTkbDaysSelected([mobileDay || todayTkbKey || '2']);
  }

  function toggleDay(dayKey) {
    if (editingId) {
      setTkbDaysSelected([dayKey]);
      return;
    }
    setTkbDaysSelected((prev) =>
      prev.includes(dayKey)
        ? prev.length > 1
          ? prev.filter((d) => d !== dayKey)
          : prev
        : [...prev, dayKey]
    );
  }

  function openQuickAdd(dayKey, sessionKey, typeKey = 'chinh') {
    setEditingId(null);
    setTkbSubject('');
    setTkbTime('');
    setTkbNote('');
    setTkbDaysSelected([dayKey]);
    setTkbSession(sessionKey);
    setTkbType(typeKey);
    setShowTkbForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleEditItem(item) {
    setEditingId(item.id);
    setTkbSubject(item.title || '');
    setTkbTime(item.start_time || '');
    setTkbSession(item.session || 'Sáng');
    setTkbType(item.type || 'chinh');
    setTkbNote(item.text || '');
    setTkbDaysSelected([item.day]);
    setShowTkbForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleCopyItem(item) {
    setEditingId(null);
    setTkbSubject(item.title || '');
    setTkbTime(item.start_time || '');
    setTkbSession(item.session || 'Sáng');
    setTkbType(item.type || 'chinh');
    setTkbNote(item.text || '');
    setTkbDaysSelected([item.day]);
    setShowTkbForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!tkbSubject.trim() || tkbDaysSelected.length === 0) return;

    if (editingId) {
      const ok = await onUpdateTkb(editingId, {
        title: tkbSubject.trim(),
        start_time: tkbTime || null,
        member_name: selectedKid,
        note: JSON.stringify({
          day: tkbDaysSelected[0],
          session: tkbSession,
          type: tkbType,
          text: tkbNote.trim() || '',
        }),
      });
      if (ok) {
        resetForm();
        setShowTkbForm(false);
      }
      return;
    }

    const rows = tkbDaysSelected.map((day) => ({
      title: tkbSubject.trim(),
      category: 'tkb',
      event_date: '2099-01-01',
      start_time: tkbTime || null,
      member_name: selectedKid,
      note: JSON.stringify({
        day,
        session: tkbSession,
        type: tkbType,
        text: tkbNote.trim() || '',
      }),
    }));
    const ok = await onAddTkbBulk(rows);
    if (ok) {
      resetForm();
      setShowTkbForm(false);
    }
  }

  const activeMobileDayObj =
    TKB_DAYS.find((d) => d.key === mobileDay) || TKB_DAYS[0];
  const activeMobileItems = allKidTkbRows.filter((r) => r.day === mobileDay);

  return (
    <div className="space-y-4">
      {/* Thanh chọn học sinh + Chú thích 3 nhóm */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {KIDS.map((kid) => {
            const meta = getMemberMeta(kid);
            const active = selectedKid === kid;
            return (
              <button
                key={kid}
                onClick={() => {
                  setSelectedKid(kid);
                  resetForm();
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-extrabold border transition cursor-pointer ${
                  active
                    ? `bg-gradient-to-r ${meta.avatarBg} text-white border-transparent shadow-md`
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="text-base">{meta.icon}</span>
                <span>{kid}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TYPE_ORDER.map((k) => {
            const v = TKB_TYPES[k];
            return (
              <span
                key={k}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 ${v.card}`}
              >
                <span>{v.icon}</span>
                <span>
                  {v.label}: {tkbCounts[k]}
                </span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Form thêm / sửa / copy lịch học */}
      {showTkbForm && (
        <form
          onSubmit={handleSubmit}
          className={`bg-white rounded-3xl p-4 md:p-5 shadow-md border space-y-3 ${
            editingId ? 'border-amber-300' : 'border-indigo-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className={`text-xs font-extrabold uppercase tracking-wide ${
                editingId ? 'text-amber-700' : 'text-indigo-700'
              }`}
            >
              {editingId
                ? `✏️ Sửa lịch học của ${selectedKid}`
                : `+ Thêm / Copy lịch học cho ${selectedKid} (chọn nhiều thứ cùng lúc)`}
            </div>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowTkbForm(false);
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Hủy sửa
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {TYPE_ORDER.map((k) => {
              const v = TKB_TYPES[k];
              return (
                <button
                  type="button"
                  key={k}
                  onClick={() => setTkbType(k)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    tkbType === k
                      ? `${v.pill} border-transparent shadow-sm`
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {v.icon} {v.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1">
              {editingId ? 'Thứ:' : 'Áp dụng cho:'}
            </span>
            {TKB_DAYS.map((d) => {
              const active = tkbDaysSelected.includes(d.key);
              return (
                <button
                  type="button"
                  key={d.key}
                  onClick={() => toggleDay(d.key)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? editingId
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {d.short}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <select
              value={tkbSession}
              onChange={(e) => setTkbSession(e.target.value)}
              className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200"
            >
              {TKB_SESSIONS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.icon} {s.label}
                </option>
              ))}
            </select>
            <input
              type="time"
              value={tkbTime}
              onChange={(e) => setTkbTime(e.target.value)}
              className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200"
            />
            <input
              type="text"
              placeholder="Tên môn / hoạt động (VD: Toán, Anh văn, Bóng rổ...)"
              value={tkbSubject}
              onChange={(e) => setTkbSubject(e.target.value)}
              className="sm:col-span-6 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Ghi chú (phòng học, địa điểm, đồ dùng cần mang...)"
              value={tkbNote}
              onChange={(e) => setTkbNote(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            />
            <button
              type="submit"
              className={`hover:opacity-95 text-white font-bold px-6 py-2.5 rounded-2xl text-sm shadow-sm cursor-pointer ${
                editingId
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                  : 'bg-gradient-to-r from-indigo-500 to-blue-600'
              }`}
            >
              {editingId ? 'Cập nhật' : `Lưu (${tkbDaysSelected.length} ngày)`}
            </button>
          </div>
        </form>
      )}

      {/* BẢNG TKB DUY NHẤT (Máy tính / iPad) */}
      <div className="hidden lg:block bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200">
                <th className="w-24 p-3 text-left text-xs font-extrabold text-slate-500 uppercase tracking-wider border-r border-slate-200">
                  Buổi
                </th>
                {TKB_DAYS.map((day) => {
                  const isToday = day.key === todayTkbKey;
                  return (
                    <th
                      key={day.key}
                      className={`p-3 text-center border-r last:border-r-0 border-slate-200 ${
                        isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'
                      }`}
                    >
                      <div className="text-sm font-extrabold">{day.label}</div>
                      {isToday && (
                        <div className="text-[10px] font-bold text-indigo-100 mt-0.5">
                          Hôm nay
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {TKB_SESSIONS.map((session) => (
                <tr key={session.key} className="border-b last:border-b-0 border-slate-200 align-top">
                  <td className={`p-3 border-r border-slate-200 ${session.bg}`}>
                    <div className="flex flex-col items-center justify-center gap-1 py-3 text-center">
                      <span className="text-2xl">{session.icon}</span>
                      <span className="text-xs font-extrabold uppercase tracking-wide">
                        {session.label}
                      </span>
                    </div>
                  </td>

                  {TKB_DAYS.map((day) => {
                    const isToday = day.key === todayTkbKey;
                    const cellItems = allKidTkbRows
                      .filter((r) => r.day === day.key && r.session === session.key)
                      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));

                    return (
                      <td
                        key={day.key}
                        className={`p-2 border-r last:border-r-0 border-slate-100 transition ${
                          isToday ? 'bg-indigo-50/35' : 'bg-white'
                        }`}
                      >
                        <div className="space-y-2 min-h-[120px] flex flex-col">
                          {TYPE_ORDER.map((typeKey) => {
                            const groupItems = cellItems.filter(
                              (i) => (i.type || 'chinh') === typeKey
                            );
                            if (groupItems.length === 0) return null;
                            const typeMeta = TKB_TYPES[typeKey];

                            return (
                              <div key={typeKey} className="space-y-1">
                                <div
                                  className={`text-[9px] font-extrabold uppercase tracking-wider px-1 ${typeMeta.groupTitle}`}
                                >
                                  {typeMeta.icon} {typeMeta.label}
                                </div>
                                {groupItems.map((item) => (
                                  <div
                                    key={item.id}
                                    className={`group rounded-xl p-1.5 border text-left ${typeMeta.card}`}
                                  >
                                    <div className="flex items-start justify-between gap-1">
                                      <div className="font-bold text-[11px] leading-snug">
                                        {item.title}
                                      </div>
                                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition shrink-0">
                                        <button
                                          onClick={() => handleEditItem(item)}
                                          className="text-[10px] text-amber-600 font-bold cursor-pointer"
                                          title="Sửa"
                                        >
                                          ✏️
                                        </button>
                                        <button
                                          onClick={() => handleCopyItem(item)}
                                          className="text-[10px] text-indigo-600 font-bold cursor-pointer"
                                          title="Copy sang thứ khác"
                                        >
                                          ⧉
                                        </button>
                                        <button
                                          onClick={() => onDelete(item.id)}
                                          className="text-[10px] text-rose-500 font-bold cursor-pointer"
                                          title="Xóa"
                                        >
                                          ✕
                                        </button>
                                      </div>
                                    </div>
                                    {item.start_time && (
                                      <div className="text-[10px] font-semibold opacity-75">
                                        🕒 {item.start_time}
                                      </div>
                                    )}
                                    {item.text && (
                                      <div className="text-[10px] opacity-80 leading-tight">
                                        {item.text}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            );
                          })}

                          <button
                            onClick={() => openQuickAdd(day.key, session.key)}
                            className="mt-auto w-full py-1 rounded-lg text-[10px] font-bold text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                          >
                            + Thêm
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GIAO DIỆN ĐIỆN THOẠI: Thanh chọn nhanh 1 ngày (T2 → CN), cực gọn và dễ đọc */}
      <div className="lg:hidden space-y-3">
        {/* Thanh 7 nút Thứ nằm ngang */}
        <div className="grid grid-cols-7 gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-sm">
          {TKB_DAYS.map((day) => {
            const isSelected = day.key === mobileDay;
            const isToday = day.key === todayTkbKey;
            const count = allKidTkbRows.filter((r) => r.day === day.key).length;
            return (
              <button
                key={day.key}
                onClick={() => setMobileDay(day.key)}
                className={`py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : isToday
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-extrabold">{day.short}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    count > 0
                      ? isSelected
                        ? 'bg-amber-300'
                        : 'bg-indigo-500'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Tiêu đề ngày đang xem */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-800">
              {activeMobileDayObj.label}
            </h3>
            {mobileDay === todayTkbKey && (
              <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                Hôm nay
              </span>
            )}
          </div>
          <span className="text-xs font-semibold text-slate-400">
            {activeMobileItems.length} môn / hoạt động
          </span>
        </div>

        {/* 3 thẻ Buổi (Sáng / Chiều / Tối) của ngày đang chọn */}
        {TKB_SESSIONS.map((session) => {
          const sessionItems = activeMobileItems
            .filter((r) => r.session === session.key)
            .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));

          return (
            <div
              key={session.key}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden"
            >
              <div
                className={`px-4 py-2.5 flex items-center justify-between border-b border-slate-100 ${session.bg}`}
              >
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <span className="text-lg">{session.icon}</span>
                  <span>Buổi {session.label}</span>
                </div>
                <button
                  onClick={() => openQuickAdd(mobileDay, session.key)}
                  className="text-xs font-bold text-indigo-700 bg-white/80 px-2.5 py-1 rounded-xl border border-white active:scale-95"
                >
                  + Thêm
                </button>
              </div>

              <div className="p-3 space-y-2.5">
                {sessionItems.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-2">
                    Chưa có lịch buổi {session.label.toLowerCase()}
                  </p>
                ) : (
                  TYPE_ORDER.map((typeKey) => {
                    const groupItems = sessionItems.filter(
                      (i) => (i.type || 'chinh') === typeKey
                    );
                    if (groupItems.length === 0) return null;
                    const typeMeta = TKB_TYPES[typeKey];

                    return (
                      <div key={typeKey} className="space-y-1.5">
                        <div
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-1 ${typeMeta.groupTitle}`}
                        >
                          {typeMeta.icon} {typeMeta.label}
                        </div>
                        {groupItems.map((item) => (
                          <div
                            key={item.id}
                            className={`rounded-2xl p-3 border space-y-1.5 ${typeMeta.card}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-bold text-sm leading-snug">
                                {item.title}
                              </div>
                              {item.start_time && (
                                <span className="text-[11px] font-bold bg-white/70 px-2 py-0.5 rounded-lg shrink-0">
                                  🕒 {item.start_time}
                                </span>
                              )}
                            </div>
                            {item.text && (
                              <p className="text-xs opacity-85 leading-relaxed">
                                {item.text}
                              </p>
                            )}
                            <div className="flex items-center justify-end gap-3 pt-1 border-t border-black/5">
                              <button
                                onClick={() => handleEditItem(item)}
                                className="text-[11px] font-bold text-amber-700"
                              >
                                ✏️ Sửa
                              </button>
                              <button
                                onClick={() => handleCopyItem(item)}
                                className="text-[11px] font-bold text-indigo-700"
                              >
                                ⧉ Copy
                              </button>
                              <button
                                onClick={() => onDelete(item.id)}
                                className="text-[11px] font-bold text-rose-600"
                              >
                                ✕ Xóa
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
