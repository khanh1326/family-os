import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const FINANCE_CATS = {
  luong: { label: 'Lương / Thu nhập', icon: '💵', bar: 'bg-emerald-500' },
  an_uong: { label: 'Ăn uống', icon: '🍜', bar: 'bg-amber-500' },
  dien: { label: 'Tiền điện', icon: '⚡', bar: 'bg-yellow-500' },
  nuoc: { label: 'Tiền nước', icon: '💧', bar: 'bg-sky-500' },
  internet: { label: 'Internet', icon: '📶', bar: 'bg-indigo-500' },
  mua_sam: { label: 'Mua sắm', icon: '🛍️', bar: 'bg-violet-500' },
  khac: { label: 'Khác', icon: '🧾', bar: 'bg-rose-500' },
};

export default function FinanceManager({ currentUser }) {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [type, setType] = useState('chi');
  const [category, setCategory] = useState('an_uong');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchTransactions();
  }, [month]);

  async function fetchTransactions() {
    const start = `${month}-01`;
    const end = `${month}-31`;
    const { data } = await supabase
      .from('family_transactions')
      .select('*')
      .gte('transaction_date', start)
      .lte('transaction_date', end)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) setItems(data);
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    const { error } = await supabase.from('family_transactions').insert([
      {
        type,
        category,
        amount: Number(amount),
        note: note.trim() || null,
        member_name: currentUser || 'Cả nhà',
        transaction_date: date,
      },
    ]);
    if (!error) {
      setAmount('');
      setNote('');
      setShowForm(false);
      fetchTransactions();
    }
  }

  async function deleteItem(id) {
    await supabase.from('family_transactions').delete().eq('id', id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  const totalThu = items
    .filter((i) => i.type === 'thu')
    .reduce((s, i) => s + Number(i.amount), 0);
  const totalChi = items
    .filter((i) => i.type === 'chi')
    .reduce((s, i) => s + Number(i.amount), 0);
  const balance = totalThu - totalChi;
  const spendRatio =
    totalThu > 0 ? Math.min(100, Math.round((totalChi / totalThu) * 100)) : 0;

  const expenseByCat = Object.entries(
    items
      .filter((i) => i.type === 'chi')
      .reduce((acc, i) => {
        acc[i.category] = (acc[i.category] || 0) + Number(i.amount);
        return acc;
      }, {})
  )
    .map(([catKey, value]) => ({
      catKey,
      value,
      percent: totalChi > 0 ? Math.round((value / totalChi) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="w-full p-3 md:p-5 space-y-5">
      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-500 to-teal-600 rounded-3xl p-5 md:p-6 text-white shadow-lg shadow-emerald-200/60">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 blur-xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shadow-inner">
              💰
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold">Quản lý thu chi</h2>
              <p className="text-emerald-50 text-xs md:text-sm mt-0.5">
                Theo dõi thu nhập, biểu đồ chi tiêu & ngân sách gia đình
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3.5 py-2 rounded-2xl bg-white/95 text-slate-800 text-xs md:text-sm font-bold shadow-sm focus:outline-none"
            />
            <button
              onClick={() => setShowForm((v) => !v)}
              className="bg-white text-emerald-700 hover:bg-emerald-50 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
            >
              {showForm ? '✕ Đóng' : '+ Thêm giao dịch'}
            </button>
          </div>
        </div>
      </div>

      {/* Form thêm giao dịch (ẩn mặc định) */}
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 md:p-5 border border-emerald-200 shadow-md grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-3 flex rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setType('chi');
                setCategory('an_uong');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                type === 'chi'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/50'
              }`}
            >
              Chi ra
            </button>
            <button
              type="button"
              onClick={() => {
                setType('thu');
                setCategory('luong');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                type === 'thu'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/50'
              }`}
            >
              Thu vào
            </button>
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          >
            {Object.entries(FINANCE_CATS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.icon} {v.label}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Số tiền (VNĐ)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="sm:col-span-3 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            autoFocus
          />

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="sm:col-span-3 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          />

          <input
            type="text"
            placeholder="Ghi chú (VD: Tiền điện tháng 12, đi siêu thị...)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="sm:col-span-9 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          />

          <button
            type="submit"
            className="sm:col-span-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-95 text-white font-bold py-2.5 rounded-2xl text-sm shadow-sm cursor-pointer active:scale-[0.99] transition"
          >
            Lưu giao dịch
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white border border-emerald-100 rounded-3xl p-4 shadow-sm">
          <div className="text-xs font-bold text-emerald-600">📈 Tổng thu</div>
          <div className="text-xl font-extrabold text-emerald-600 mt-1">
            +{totalThu.toLocaleString('vi-VN')} đ
          </div>
        </div>
        <div className="bg-white border border-rose-100 rounded-3xl p-4 shadow-sm">
          <div className="text-xs font-bold text-rose-600">📉 Tổng chi</div>
          <div className="text-xl font-extrabold text-rose-600 mt-1">
            -{totalChi.toLocaleString('vi-VN')} đ
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-3xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500">🏦 Số dư còn lại</div>
          <div
            className={`text-xl font-extrabold mt-1 ${
              balance >= 0 ? 'text-blue-600' : 'text-rose-600'
            }`}
          >
            {balance.toLocaleString('vi-VN')} đ
          </div>
        </div>
      </div>

      {(totalThu > 0 || expenseByCat.length > 0) && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200/70 shadow-sm space-y-4">
          {totalThu > 0 && (
            <div className="space-y-2 pb-3 border-b border-slate-100">
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>Tỷ lệ đã chi tiêu so với thu nhập</span>
                <span className={spendRatio > 80 ? 'text-rose-600' : 'text-emerald-600'}>
                  {spendRatio}%
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    spendRatio > 80 ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${spendRatio}%` }}
                />
              </div>
            </div>
          )}

          {expenseByCat.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-slate-800">
                📊 Phân bổ chi tiêu tháng này
              </h3>
              <div className="space-y-2.5">
                {expenseByCat.map(({ catKey, value, percent }) => {
                  const cat = FINANCE_CATS[catKey] || FINANCE_CATS.khac;
                  return (
                    <div key={catKey} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-700">
                          {cat.icon} {cat.label}
                        </span>
                        <span className="text-slate-600">
                          {value.toLocaleString('vi-VN')} đ ({percent}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${cat.bar}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center text-slate-400 border border-dashed border-slate-200 text-sm space-y-2">
            <p>Chưa có giao dịch nào trong tháng này.</p>
            <button
              onClick={() => setShowForm(true)}
              className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
            >
              + Thêm giao dịch đầu tiên
            </button>
          </div>
        ) : (
          items.map((item) => {
            const cat = FINANCE_CATS[item.category] || {
              label: item.category,
              icon: '🧾',
            };
            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl p-4 border border-slate-200/70 shadow-sm hover:shadow-md transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-xl ${
                      item.type === 'thu'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {cat.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm md:text-base text-slate-800 truncate">
                      {cat.label}
                      {item.note ? ` — ${item.note}` : ''}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {item.transaction_date} • 👤 {item.member_name || 'Cả nhà'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`font-extrabold text-sm md:text-base ${
                      item.type === 'thu' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {item.type === 'thu' ? '+' : '-'}
                    {Number(item.amount).toLocaleString('vi-VN')} đ
                  </span>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="text-xs text-slate-400 hover:text-red-500 font-semibold px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}