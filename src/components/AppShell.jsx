import { getMemberMeta } from '../familyMembers';

export default function AppShell({
  activeTab,
  onChangeTab,
  currentUser,
  onLogout,
  userIsAdmin,
  children,
}) {
  const meta = getMemberMeta(currentUser);

  const navItems = [
    { id: 'home', label: 'Trang chủ', icon: '🏠' },
    { id: 'calendar', label: 'Lịch & Bài', icon: '📅' },
    { id: 'chores', label: 'Việc nhà', icon: '✅' },
    { id: 'health', label: 'Sức khỏe', icon: '🏥' },
    ...(userIsAdmin
      ? [
          { id: 'work', label: 'Công việc', icon: '💼' },
          { id: 'finance', label: 'Thu chi', icon: '💰' },
        ]
      : []),
    { id: 'shopping', label: 'Mua sắm', icon: '🛒' },
    { id: 'diary', label: 'Kỷ niệm', icon: '📸' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Sticky Top Header & Navigation Bar (Mobile-first) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="max-w-6xl mx-auto px-3 md:px-5 pt-2.5 pb-2 space-y-2">
          {/* Dòng trên: Logo + Người dùng + Đăng xuất */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center text-white text-base shadow-sm shrink-0">
                🏡
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-sm font-black text-slate-800 tracking-tight truncate">
                  Family OS
                </div>
                <div className="text-[10px] font-semibold text-slate-400">
                  {userIsAdmin ? 'Quản trị viên (Admin)' : 'Thành viên gia đình'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.badge}`}
              >
                <span>{meta.icon}</span>
                <span>{currentUser}</span>
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="text-[11px] font-bold text-slate-500 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 px-2.5 py-1 rounded-full transition cursor-pointer"
              >
                Đổi người
              </button>
            </div>
          </div>

          {/* Dòng dưới: Thanh tab cuộn ngang mượt mà trên điện thoại */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Nội dung chính */}
      <main className="flex-1 max-w-6xl w-full mx-auto pb-6">{children}</main>
    </div>
  );
}
