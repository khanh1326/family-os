import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { FAMILY_MEMBERS, getMemberMeta, isAdmin } from '../familyMembers';

const HEALTH_TYPES = [
  { id: 'checkup', label: 'Khám bệnh', icon: '🩺' },
  { id: 'med', label: 'Uống thuốc', icon: '💊' },
  { id: 'metric', label: 'Chỉ số (cao/nặng)', icon: '📏' },
  { id: 'vaccine', label: 'Tiêm chủng', icon: '💉' },
];

export default function HealthManager({ currentUser, userIsAdmin }) {
  const admin = userIsAdmin ?? isAdmin(currentUser);
  const [records, setRecords] = useState([]);
  const [filterMember, setFilterMember] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const [type, setType] = useState('checkup');
  const [member, setMember] = useState('Tiger');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [followUpDate, setFollowUpDate] = useState('');

  useEffect(() => {
    fetchRecords();
  }, []);

  async function fetchRecords() {
    const { data } = await supabase
      .from('family_notes')
      .select('*')
      .like('content', '[HEALTH]%')
      .order('created_at', { ascending: false });

    if (data) {
      const parsed = data
        .map((row) => {
          try {
            const payload = JSON.parse(row.content.replace('[HEALTH]', ''));
            return { id: row.id, ...payload };
          } catch {
            return null;
          }
        })
        .filter(Boolean);
      setRecords(parsed);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      type,
      member,
      title: title.trim(),
      note: note.trim(),
      date,
      followUpDate,
      createdBy: currentUser,
    };
    const { error } = await supabase.from('family_notes').insert([
      {
        content: `[HEALTH]${JSON.stringify(payload)}`,
        author_name: member,
        is_pinned: false,
      },
    ]);
    if (!error) {
      setTitle('');
      setNote('');
      setFollowUpDate('');
      setShowForm(false);
      fetchRecords();
    }
  }

  async function handleDelete(id) {
    await supabase.from('family_notes').delete().eq('id', id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  // Admin thấy cả nhà. Tiger/Ken chỉ thấy hồ sơ sức khỏe của riêng mình.
  const visible = admin ? records : records.filter((r) => r.member === currentUser);
  const filtered =
    admin && filterMember !== 'all'
      ? visible.filter((r) => r.member === filterMember)
      : visible;

  return (
    <div className="w-full p-3 md:p-5 space-y-4">
      <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-3xl p-5 text-white shadow-lg flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-2xl">
            🏥
          </div>
          <div>
            <h2 className="text-lg md:text-2xl font-extrabold">Sức khỏe gia đình</h2>
            <p className="text-emerald-50 text-xs md:text-sm">
              {visible.length} ghi chép khám bệnh, thuốc & chỉ số
            </p>
          </div>
        </div>
        {admin && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-white text-teal-600 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm cursor-pointer active:scale-95"
          >
            {showForm ? '✕ Đóng' : '+ Thêm ghi chép'}
          </button>
        )}
      </div>

      {admin && (
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilterMember('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              filterMember === 'all'
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            Tất cả ({visible.length})
          </button>
          {FAMILY_MEMBERS.map((m) => (
            <button
              key={m.name}
              onClick={() => setFilterMember(m.name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                filterMember === m.name
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {m.icon} {m.name}
            </button>
          ))}
        </div>
      )}

      {admin && showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 border border-teal-200 shadow-md space-y-3"
        >
          <div className="flex flex-wrap gap-1.5">
            {HEALTH_TYPES.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => setType(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  type === t.id
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <select
              value={member}
              onChange={(e) => setMember(e.target.value)}
              className="sm:col-span-3 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            >
              {FAMILY_MEMBERS.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.icon} {m.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Nội dung (VD: Khám răng, Vitamin D, Cao 1m25...)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-5 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
              required
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="sm:col-span-4 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            />
            <input
              type="text"
              placeholder="Ghi chú / liều lượng / bác sĩ dặn..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="sm:col-span-8 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            />
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              title="Ngày tái khám (nếu có)"
              className="sm:col-span-4 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-teal-600 text-white font-bold text-xs px-5 py-2.5 rounded-2xl cursor-pointer active:scale-95"
            >
              Lưu hồ sơ
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200">
            Chưa có ghi chép sức khỏe nào.
          </div>
        ) : (
          filtered.map((item) => {
            const meta = getMemberMeta(item.member);
            const tMeta = HEALTH_TYPES.find((t) => t.id === item.type) || HEALTH_TYPES[0];
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm flex items-start justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-extrabold text-sm text-slate-800">
                    {tMeta.icon} {item.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className={`px-2 py-0.5 rounded-full font-bold border ${meta.badge}`}>
                      {meta.icon} {item.member}
                    </span>
                    <span className="px-2 py-0.5 rounded-full font-semibold bg-slate-100 text-slate-600">
                      📅 {item.date?.split('-').reverse().join('/')}
                    </span>
                    {item.followUpDate && (
                      <span className="px-2 py-0.5 rounded-full font-bold bg-rose-50 text-rose-600 border border-rose-200">
                        🔔 Tái khám: {item.followUpDate.split('-').reverse().join('/')}
                      </span>
                    )}
                  </div>
                  {item.note && (
                    <p className="text-xs text-slate-600 pt-0.5">{item.note}</p>
                  )}
                </div>
                {admin && (
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-xs text-slate-400 hover:text-rose-500 font-semibold cursor-pointer shrink-0"
                  >
                    Xóa
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}