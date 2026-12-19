import { useState } from 'react';
import { FAMILY_MEMBERS, getMemberMeta } from '../familyMembers';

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
  const [showPicker, setShowPicker] = useState(false);
  const currentMeta = getMemberMeta(currentUser);

  const pickMember = (name) => {
    onSelectUser(name);
    setShowPicker(false);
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
            <p className="text-[11px] font-medium text-slate-400">Nhà Ba Khánh & Mẹ My</p>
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

        {/* Bộ chọn nhanh 4 thành viên */}
        <div className="pt-4 border-t border-slate-100 relative">
          {showPicker && (
            <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-2xl p-2 shadow-xl border border-slate-200 space-y-1 z-50">
              <div className="px-2 py-1 text-[10px] font-extrabold text-slate-400 uppercase tracking-wide">
                Ai đang dùng?
              </div>
              {FAMILY_MEMBERS.map((m) => (
                <button
                  key={m.name}
                  onClick={() => pickMember(m.name)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition cursor-pointer ${
                    currentUser === m.name
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full bg-gradient-to-br ${m.avatarBg} text-white flex items-center justify-center text-sm shadow-sm`}
                  >
                    {m.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{m.name}</div>
                    <div className="text-[10px] text-slate-400">{m.role}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          <button
            onClick={() => setShowPicker((v) => !v)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/60 transition text-left cursor-pointer"
          >
            <div
              className={`w-9 h-9 rounded-full bg-gradient-to-br ${currentMeta.avatarBg} text-white font-bold flex items-center justify-center text-lg shadow-sm`}
            >
              {currentMeta.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-800 truncate">
                {currentUser || 'Chọn thành viên'}
              </div>
              <div className="text-[11px] text-slate-400">Chạm để đổi người</div>
            </div>
          </button>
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

        <div className="relative">
          <button
            onClick={() => setShowPicker((v) => !v)}
            className="flex items-center gap-1.5 text-xs bg-white text-slate-700 font-bold px-3 py-1.5 rounded-full border border-slate-200 shadow-sm active:scale-95 transition"
          >
            <span>{currentMeta.icon}</span>
            <span>{currentUser || 'Chọn tên'}</span>
          </button>

          {showPicker && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl p-1.5 shadow-xl border border-slate-200 space-y-1 z-50">
              {FAMILY_MEMBERS.map((m) => (
                <button
                  key={m.name}
                  onClick={() => pickMember(m.name)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition ${
                    currentUser === m.name
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="text-base">{m.icon}</span>
                  <div>
                    <div className="text-xs font-bold">{m.name}</div>
                    <div className="text-[10px] text-slate-400">{m.role}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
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