import { getMemberMeta } from '../familyMembers';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: '🏠', activeBg: 'bg-blue-600', activePill: 'bg-blue-600 text-white shadow-sm' },
  { id: 'calendar', label: 'Lịch', icon: '📅', activeBg: 'bg-sky-600', activePill: 'bg-sky-600 text-white shadow-sm' },
  { id: 'chores', label: 'Việc nhà', icon: '✅', activeBg: 'bg-amber-500', activePill: 'bg-amber-500 text-white shadow-sm' },
  { id: 'finance', label: 'Thu chi', icon: '💰', activeBg: 'bg-emerald-600', activePill: 'bg-emerald-600 text-white shadow-sm', adminOnly: true },
  { id: 'shopping', label: 'Mua sắm', icon: '🛒', activeBg: 'bg-violet-600', activePill: 'bg-violet-600 text-white shadow-sm' },
  { id: 'diary', label: 'Nhật ký', icon: '📸', activeBg: 'bg-rose-500', activePill: 'bg-rose-500 text-white shadow-sm' },
];

export default function AppShell({
  activeTab,
  onChangeTab,
  currentUser,
  onLogout,
  userIsAdmin = false,
  children,
}) {
  const currentMeta = getMemberMeta(currentUser);
  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || userIsAdmin);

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
            <p className="text-[11px] font-medium text-slate-400">Nhà Ba Khánh & Mẹ My</p>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1">
          {visibleNavItems.map((item) => {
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

        {/* Thông tin tài khoản + nút Đăng xuất */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div
              className={`w-9 h-9 rounded-full bg-gradient-to-br ${currentMeta.avatarBg} text-white font-bold flex items-center justify-center text-lg shadow-sm shrink-0`}
            >
              {currentMeta.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-800 truncate">
                {currentUser}
              </div>
              <div className="text-[10px] font-semibold text-slate-400">
                {userIsAdmin ? '👑 Quản trị viên' : '🎓 Thành viên'}
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full py-2 rounded-2xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 transition cursor-pointer active:scale-[0.98]"
          >
            🚪 Đăng xuất
          </button>
        </div>
      </aside>

      {/* CỤM HEADER + THANH ĐIỀU HƯỚNG CỐ ĐỊNH TRÊN ĐẦU (Điện thoại) */}
      <div className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 shadow-sm">
        {/* Dòng 1: Logo + Tài khoản + Thoát */}
        <header className="px-3 py-2 flex items-center justify-between gap-2 border-b border-slate-100">
          <button
            onClick={() => onChangeTab('home')}
            className="flex items-center gap-2 cursor-pointer active:scale-95 transition"
          >
            <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-sm shadow-sm">
              🏡
            </span>
            <span className="font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent text-sm leading-none">
              Family OS
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 text-[11px] bg-slate-50 text-slate-700 font-bold px-2.5 py-1 rounded-full border border-slate-200">
              <span>{currentMeta.icon}</span>
              <span>{currentUser}</span>
            </div>
            <button
              onClick={onLogout}
              className="text-[11px] font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200/70 active:scale-95 transition"
              title="Đăng xuất"
            >
              Thoát
            </button>
          </div>
        </header>

        {/* Dòng 2: Thanh điều hướng cố định cho mọi trang */}
        <nav
          className={`grid gap-1 px-2 py-1.5 ${
            userIsAdmin ? 'grid-cols-6' : 'grid-cols-5'
          }`}
        >
          {visibleNavItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-xl text-[10px] font-bold transition-all active:scale-95 ${
                  active
                    ? item.activePill
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Nội dung chính full màn hình */}
      <main className="flex-1 w-full min-w-0 pb-6 md:pb-10">{children}</main>
    </div>
  );
}
