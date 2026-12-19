import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const CATEGORIES = {
  thuc_pham: { label: 'Thực phẩm', icon: '🥦', color: 'bg-emerald-100 text-emerald-700' },
  do_dung: { label: 'Đồ dùng', icon: '🧴', color: 'bg-blue-100 text-blue-700' },
  khac: { label: 'Khác', icon: '📦', color: 'bg-slate-100 text-slate-700' },
};

export default function ShoppingList({ currentUser }) {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('thuc_pham');
  const [cost, setCost] = useState('');
  const [assignedTo, setAssignedTo] = useState(currentUser || '');

  useEffect(() => {
    fetchItems();
  }, []);

  async function fetchItems() {
    const { data } = await supabase
      .from('shopping_items')
      .select('*')
      .order('is_bought', { ascending: true })
      .order('created_at', { ascending: false });
    if (data) setItems(data);
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await supabase.from('shopping_items').insert([
      {
        name: name.trim(),
        category,
        estimated_cost: Number(cost) || 0,
        assigned_to: assignedTo || null,
        is_bought: false,
      },
    ]);
    if (!error) {
      setName('');
      setCost('');
      setShowForm(false);
      fetchItems();
    }
  }

  async function toggleBought(item) {
    const { error } = await supabase
      .from('shopping_items')
      .update({ is_bought: !item.is_bought })
      .eq('id', item.id);
    if (!error) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, is_bought: !i.is_bought } : i
        )
      );
    }
  }

  async function deleteItem(id) {
    await supabase.from('shopping_items').delete().eq('id', id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  const totalCost = items.reduce(
    (sum, i) => sum + (Number(i.estimated_cost) || 0),
    0
  );
  const boughtCount = items.filter((i) => i.is_bought).length;

  return (
    <div className="w-full p-3 md:p-5 space-y-5">
      <div className="relative overflow-hidden bg-gradient-to-r from-violet-500 to-purple-600 rounded-3xl p-5 md:p-6 text-white shadow-lg shadow-violet-200/60">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 blur-xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shadow-inner">
              🛒
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold">Quản lý mua sắm</h2>
              <p className="text-violet-100 text-xs md:text-sm mt-0.5">
                Đã mua {boughtCount}/{items.length} món trong danh sách
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-white/20 backdrop-blur-md rounded-2xl px-4 py-2 text-right">
              <div className="text-[10px] text-violet-100">Dự kiến chi</div>
              <div className="text-base md:text-lg font-extrabold">
                {totalCost.toLocaleString('vi-VN')} đ
              </div>
            </div>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="bg-white text-violet-700 hover:bg-violet-50 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
            >
              {showForm ? '✕ Đóng' : '+ Thêm món'}
            </button>
          </div>
        </div>
      </div>

      {/* Form thêm món (ẩn mặc định) */}
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 md:p-5 shadow-md border border-violet-200 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <input
            type="text"
            placeholder="Tên món cần mua (VD: Sữa tươi, Rau cải...)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:col-span-5 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            autoFocus
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          >
            <option value="thuc_pham">🥦 Thực phẩm</option>
            <option value="do_dung">🧴 Đồ dùng</option>
            <option value="khac">📦 Khác</option>
          </select>
          <input
            type="number"
            placeholder="Giá dự kiến"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          />
          <input
            type="text"
            placeholder="Người mua"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className="sm:col-span-3 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
          />
          <button
            type="submit"
            className="sm:col-span-12 bg-gradient-to-r from-violet-500 to-purple-600 hover:opacity-95 text-white font-bold py-3 rounded-2xl text-sm shadow-sm cursor-pointer active:scale-[0.99] transition"
          >
            Lưu vào danh sách mua
          </button>
        </form>
      )}

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-3xl border border-dashed border-slate-200 text-slate-400 text-sm space-y-2">
            <p>Chưa có món nào cần mua.</p>
            <button
              onClick={() => setShowForm(true)}
              className="text-xs font-bold text-violet-600 hover:underline cursor-pointer"
            >
              + Thêm món đầu tiên
            </button>
          </div>
        ) : (
          items.map((item) => {
            const cat = CATEGORIES[item.category] || CATEGORIES.khac;
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 p-4 rounded-3xl border transition-all ${
                  item.is_bought
                    ? 'bg-slate-50 border-slate-100 opacity-65'
                    : 'bg-white border-slate-200/70 shadow-sm hover:shadow-md'
                }`}
              >
                <div
                  onClick={() => toggleBought(item)}
                  className="flex items-center gap-3.5 flex-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.is_bought}
                    onChange={() => {}}
                    className="w-5 h-5 accent-violet-600 cursor-pointer"
                  />
                  <div>
                    <div
                      className={`font-bold text-sm md:text-base ${
                        item.is_bought
                          ? 'line-through text-slate-400'
                          : 'text-slate-800'
                      }`}
                    >
                      {item.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold ${cat.color}`}
                      >
                        {cat.icon} {cat.label}
                      </span>
                      {item.assigned_to && (
                        <span className="text-slate-500 font-medium">
                          👤 {item.assigned_to}
                        </span>
                      )}
                      {Number(item.estimated_cost) > 0 && (
                        <span className="text-violet-600 font-bold">
                          {Number(item.estimated_cost).toLocaleString('vi-VN')} đ
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => deleteItem(item.id)}
                  className="text-xs text-slate-400 hover:text-red-500 font-semibold px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer"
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