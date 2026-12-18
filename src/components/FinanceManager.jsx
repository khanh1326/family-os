import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const FINANCE_CATS = {
  luong: 'Lương / Thu nhập',
  an_uong: 'Ăn uống',
  dien: 'Tiền điện',
  nuoc: 'Tiền nước',
  internet: 'Internet',
  mua_sam: 'Mua sắm',
  khac: 'Khác',
};

export default function FinanceManager({ currentUser }) {
  const [items, setItems] = useState([]);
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

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">
          💰 Quản lý tài chính
        </h2>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-sm"
        />
      </div>

      {/* Thống kê thu chi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
          <div className="text-xs text-emerald-700">Tổng thu</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            +{totalThu.toLocaleString('vi-VN')} đ
          </div>
        </div>
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4">
          <div className="text-xs text-rose-700">Tổng chi</div>
          <div className="text-xl font-bold text-rose-700 mt-1">
            -{totalChi.toLocaleString('vi-VN')} đ
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Còn lại</div>
          <div
            className={`text-xl font-bold mt-1 ${
              balance >= 0 ? 'text-blue-600' : 'text-rose-600'
            }`}
          >
            {balance.toLocaleString('vi-VN')} đ
          </div>
        </div>
      </div>

      {/* Form thêm khoản thu/chi */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-3 flex rounded-xl border border-slate-200 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              setType('chi');
              setCategory('an_uong');
            }}
            className={`flex-1 py-2 text-sm font-medium cursor-pointer ${
              type === 'chi'
                ? 'bg-rose-600 text-white'
                : 'bg-white text-slate-600'
            }`}
          >
            Chi
          </button>
          <button
            type="button"
            onClick={() => {
              setType('thu');
              setCategory('luong');
            }}
            className={`flex-1 py-2 text-sm font-medium cursor-pointer ${
              type === 'thu'
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-600'
            }`}
          >
            Thu
          </button>
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:col-span-3 px-2.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
        >
          {Object.entries(FINANCE_CATS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <input
          type="number"
          placeholder="Số tiền (VNĐ)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="sm:col-span-3 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="sm:col-span-3 px-2.5 py-2 text-sm rounded-xl border border-slate-200"
        />

        <input
          type="text"
          placeholder="Ghi chú (VD: Tiền điện tháng 12...)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="sm:col-span-9 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />

        <button
          type="submit"
          className="sm:col-span-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-xl text-sm cursor-pointer"
        >
          + Lưu giao dịch
        </button>
      </form>

      {/* Danh sách giao dịch */}
      <div className="space-y-2">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-dashed border-slate-200 text-sm">
            Chưa có giao dịch nào trong tháng này.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-semibold text-sm text-slate-800">
                  {FINANCE_CATS[item.category] || item.category}
                  {item.note ? ` — ${item.note}` : ''}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {item.transaction_date} • 👤 {item.member_name || 'Cả nhà'}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`font-bold text-sm ${
                    item.type === 'thu' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {item.type === 'thu' ? '+' : '-'}
                  {Number(item.amount).toLocaleString('vi-VN')} đ
                </span>
                <button
                  onClick={() => deleteItem(item.id)}
                  className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  Xóa
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}