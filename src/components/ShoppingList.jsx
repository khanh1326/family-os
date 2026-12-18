import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const CATEGORIES = {
  thuc_pham: { label: 'Thực phẩm', color: 'bg-emerald-100 text-emerald-700' },
  do_dung: { label: 'Đồ dùng', color: 'bg-blue-100 text-blue-700' },
  khac: { label: 'Khác', color: 'bg-slate-100 text-slate-700' },
};

export default function ShoppingList({ currentUser }) {
  const [items, setItems] = useState([]);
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
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-5">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            🛒 Danh sách mua sắm
          </h2>
          <p className="text-sm text-slate-500">
            Đã mua {boughtCount}/{items.length} món
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">Dự kiến chi phí</div>
          <div className="text-lg font-bold text-emerald-600">
            {totalCost.toLocaleString('vi-VN')} đ
          </div>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          placeholder="Tên món cần mua..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="sm:col-span-5 px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:col-span-2 px-2 py-2 text-sm rounded-xl border border-slate-200 bg-white"
        >
          <option value="thuc_pham">Thực phẩm</option>
          <option value="do_dung">Đồ dùng</option>
          <option value="khac">Khác</option>
        </select>
        <input
          type="number"
          placeholder="Giá dự kiến"
          value={cost}
          onChange={(e) => setCost(e.target.value)}
          className="sm:col-span-2 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />
        <input
          type="text"
          placeholder="Người mua"
          value={assignedTo}
          onChange={(e) => setAssignedTo(e.target.value)}
          className="sm:col-span-3 px-3 py-2 text-sm rounded-xl border border-slate-200"
        />
        <button
          type="submit"
          className="sm:col-span-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
        >
          + Thêm vào danh sách
        </button>
      </form>

      <div className="space-y-2">
        {items.length === 0 ? (
          <div className="text-center py-8 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-sm">
            Chưa có món nào cần mua.
          </div>
        ) : (
          items.map((item) => {
            const cat = CATEGORIES[item.category] || CATEGORIES.khac;
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
                  item.is_bought
                    ? 'bg-slate-50 border-slate-100 opacity-65'
                    : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div
                  onClick={() => toggleBought(item)}
                  className="flex items-center gap-3 flex-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.is_bought}
                    onChange={() => {}}
                    className="w-5 h-5 accent-emerald-600 cursor-pointer"
                  />
                  <div>
                    <div
                      className={`font-medium text-sm ${
                        item.is_bought
                          ? 'line-through text-slate-400'
                          : 'text-slate-800'
                      }`}
                    >
                      {item.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium ${cat.color}`}
                      >
                        {cat.label}
                      </span>
                      {item.assigned_to && (
                        <span className="text-slate-500">
                          👤 {item.assigned_to}
                        </span>
                      )}
                      {Number(item.estimated_cost) > 0 && (
                        <span className="text-emerald-600 font-medium">
                          {Number(item.estimated_cost).toLocaleString('vi-VN')} đ
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => deleteItem(item.id)}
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