import { useState } from 'react';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: '🏠', activeBg: 'bg-blue-600', activeText: 'text-blue-600' },
  { id: 'calendar', label: 'Lịch', icon: '📅', activeBg: 'bg-sky-600', activeText: 'text-sky-600' },
  { id: 'chores', label: 'Việc nhà', icon: '✅', activeBg: 'bg-amber-500', activeText: 'text-amber-600' },
  { id: 'finance', label: 'Thu chi', icon: '💰', activeBg: 'bg-emerald-600', activeText: 'text-emerald-600' },
  { id: 'shopping', label: 'Mua sắm', icon: '🛒', activeBg: 'bg-violet-600', activeText: 'text-violet-600' },
  { id: 'diary', label: 'Nhật ký', icon: '📸', activeBg: 'bg-rose-500', activeText: 'text-rose-500' },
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
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-rose-50/20 text-slate-800 flex flex-col md:flex-row">
      {/* Sidebar máy tính / iPad */}
      <aside className="hidden md:flex md:flex-col md:w-64 shrink-0 bg-white/90 backdrop-blur-xl border-r border-slate-200/70 p-4 sticky top-0 h-screen shadow-sm">
        <div className="flex items-center gap-3 px-2 mb-7">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-2xl shadow-md shadow-blue-200">
            🏡
          </div>
          <div>
            <h1 className="text-lg font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent leading-tight">
              Family OS
            </h1>
            <p className="text-[11px] font-medium text-slate-400">Ngôi nhà số của cả nhà</p>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  active
                    ? `${item.activeBg} text-white shadow-md scale-[1.02]`
                    : 'text-slate-600 hover:bg-slate-100/80 hover:translate-x-0.5'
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
                placeholder="Tên (VD: Ba, Mẹ, Bo...)"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <div className="flex gap-1.5">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white text-xs font-semibold py-2 rounded-xl cursor-pointer"
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => setEditingUser(false)}
                  className="px-3 bg-slate-100 text-slate-600 text-xs font-semibold py-2 rounded-xl cursor-pointer"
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
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/60 transition text-left cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                {currentUser ? currentUser[0].toUpperCase() : '?'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 truncate">
                  {currentUser || 'Chọn tên thành viên'}
                </div>
                <div className="text-[11px] text-slate-400">Chạm để đổi tên</div>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Header kính mờ trên điện thoại */}
      <header className="md:hidden sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/70 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-base shadow-sm">
            🏡
          </span>
          <span className="font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent text-base">
            Family OS
          </span>
        </div>

        {editingUser ? (
          <form onSubmit={saveUser} className="flex items-center gap-1.5">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tên bạn..."
              className="w-28 px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
              autoFocus
            />
            <button
              type="submit"
              className="bg-blue-600 text-white text-xs font-semibold px-3 py-1.5 rounded-xl"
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
            className="flex items-center gap-1.5 text-xs bg-blue-50 text-blue-700 font-semibold px-3 py-1.5 rounded-full border border-blue-100 active:scale-95 transition"
          >
            <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center font-bold">
              {currentUser ? currentUser[0].toUpperCase() : '?'}
            </span>
            <span>{currentUser || 'Chọn tên'}</span>
          </button>
        )}
      </header>

      {/* Nội dung chính full màn hình */}
      <main className="flex-1 w-full min-w-0 pb-28 md:pb-10">{children}</main>

      {/* Bottom Navigation Bar nổi trên điện thoại */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-50">
        <nav className="bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-xl shadow-slate-300/40 rounded-3xl flex justify-around items-center py-2 px-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-2xl text-[10px] font-semibold transition-all duration-200 ${
                  active
                    ? `${item.activeText} bg-slate-100 scale-105`
                    : 'text-slate-400'
                }`}
              >
                <span className="text-lg leading-none">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}