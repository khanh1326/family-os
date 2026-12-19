import { useState } from 'react';
import { FAMILY_MEMBERS } from '../familyMembers';

export default function LoginScreen({ onLogin }) {
  const [selected, setSelected] = useState(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  function handleSelectMember(member) {
    setSelected(member);
    setPin('');
    setError('');
  }

  function handlePressDigit(digit) {
    if (!selected || pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setError('');

    if (nextPin.length === 4) {
      if (nextPin === selected.pin) {
        onLogin(selected.name);
      } else {
        setError('Mã PIN chưa đúng, thử lại nhé!');
        setTimeout(() => setPin(''), 400);
      }
    }
  }

  function handleBackspace() {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-[2rem] p-6 md:p-8 shadow-2xl border border-white/40 space-y-6">
        {/* Logo */}
        <div className="text-center space-y-1.5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-3xl shadow-lg shadow-blue-300/60">
            🏡
          </div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">
            Family OS
          </h1>
          <p className="text-xs font-medium text-slate-500">
            {selected
              ? `Nhập mã PIN 4 số của ${selected.name}`
              : 'Chạm vào tên của bạn để đăng nhập'}
          </p>
        </div>

        {/* Bước 1: Chọn 1 trong 4 thành viên */}
        {!selected ? (
          <div className="grid grid-cols-2 gap-3.5">
            {FAMILY_MEMBERS.map((m) => (
              <button
                key={m.name}
                onClick={() => handleSelectMember(m)}
                className="group bg-slate-50 hover:bg-white rounded-3xl p-4 border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col items-center gap-2 cursor-pointer active:scale-95"
              >
                <div
                  className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${m.avatarBg} text-white text-3xl flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                >
                  {m.icon}
                </div>
                <div className="text-center">
                  <div className="font-extrabold text-sm text-slate-800">
                    {m.name}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400">
                    {m.roleKey === 'admin' ? '👑 Quản trị viên' : m.role}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          /* Bước 2: Nhập mã PIN 4 số */
          <div className="space-y-5">
            <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${selected.avatarBg} text-white text-2xl flex items-center justify-center shadow-sm`}
                >
                  {selected.icon}
                </div>
                <div>
                  <div className="font-extrabold text-sm text-slate-800">
                    {selected.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {selected.roleKey === 'admin' ? 'Quản trị gia đình' : selected.role}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelected(null);
                  setPin('');
                  setError('');
                }}
                className="text-xs font-bold text-indigo-600 hover:underline px-2 py-1 cursor-pointer"
              >
                Đổi người
              </button>
            </div>

            {/* 4 chấm hiển thị PIN */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full transition-all duration-150 ${
                      i < pin.length
                        ? 'bg-indigo-600 scale-110'
                        : 'bg-slate-200 border border-slate-300'
                    }`}
                  />
                ))}
              </div>
              <div className="h-4 text-xs font-bold text-rose-500">
                {error}
              </div>
            </div>

            {/* Bàn phím số */}
            <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  onClick={() => handlePressDigit(digit)}
                  className="h-14 rounded-2xl bg-slate-100 hover:bg-indigo-50 text-slate-800 hover:text-indigo-700 font-extrabold text-xl transition active:scale-95 cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <div />
              <button
                onClick={() => handlePressDigit('0')}
                className="h-14 rounded-2xl bg-slate-100 hover:bg-indigo-50 text-slate-800 hover:text-indigo-700 font-extrabold text-xl transition active:scale-95 cursor-pointer"
              >
                0
              </button>
              <button
                onClick={handleBackspace}
                className="h-14 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-lg transition active:scale-95 cursor-pointer"
                title="Xóa số"
              >
                ⌫
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}