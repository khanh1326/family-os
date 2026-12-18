import { useState } from 'react';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: '🏠' },
  { id: 'calendar', label: 'Lịch', icon: '📅' },
  { id: 'chores', label: 'Việc nhà', icon: '✅' },
  { id: 'finance', label: 'Thu chi', icon: '💰' },
  { id: 'shopping', label: 'Mua sắm', icon: '🛒' },
  { id: 'diary', label: 'Nhật ký', icon: '📸' },
];

export default function AppShell({
  activeTab,
  onChangeTab,
  currentUser,
  onSelectUser,
  children,
}) {
  const [editingUser, setEditingUser] = useState(false);
  const [nameInput, setNameInput] = useState(currentUser);

  const saveUser = (e) => {
    e.preventDefault();
    onSelectUser(nameInput.trim());
    setEditingUser(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row">
      {/* Sidebar máy tính / iPad */}
      <aside className="hidden md:flex md:flex-col md:w-60 bg-white border-r border-slate-200 p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-2 px-2 mb-6">
          <span className="text-2xl">🏡</span>
          <div>
            <h1 className="text-lg font-extrabold text-blue-600 leading-tight">
              Family OS
            </h1>
            <p className="text-[11px] text-slate-400">Ngôi nhà số của cả nhà</p>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-100">
          {editingUser ? (
            <form onSubmit={saveUser} className="space-y-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Tên của bạn (VD: Bố, Mẹ...)"
                className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <div className="flex gap-1.5">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white text-xs py-1.5 rounded-lg cursor-pointer"
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => setEditingUser(false)}
                  className="px-2.5 bg-slate-100 text-slate-600 text-xs py-1.5 rounded-lg cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => {
                setNameInput(currentUser);
                setEditingUser(true);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100 transition text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                {currentUser ? currentUser[0].toUpperCase() : '?'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-700 truncate">
                  {currentUser || 'Chọn tên thành viên'}
                </div>
                <div className="text-[11px] text-slate-400">Chạm để đổi tên</div>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Header gọn trên điện thoại */}
      <header className="md:hidden sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
        <div className="font-extrabold text-blue-600 text-base">🏡 Family OS</div>
        {editingUser ? (
          <form onSubmit={saveUser} className="flex items-center gap-1.5">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tên bạn..."
              className="w-28 px-2 py-1 text-xs rounded-lg border border-slate-200"
              autoFocus
            />
            <button
              type="submit"
              className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded-lg"
            >
              Lưu
            </button>
          </form>
        ) : (
          <button
            onClick={() => {
              setNameInput(currentUser);
              setEditingUser(true);
            }}
            className="text-xs bg-blue-50 text-blue-700 font-medium px-2.5 py-1 rounded-full"
          >
            👤 {currentUser || 'Chọn tên'}
          </button>
        )}
      </header>

      {/* Nội dung chính */}
      <main className="flex-1 min-w-0 pb-24 md:pb-8">{children}</main>

      {/* Bottom Navigation Bar trên điện thoại */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around items-center py-1.5 px-1 z-50">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition ${
                active ? 'text-blue-600' : 'text-slate-400'
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}