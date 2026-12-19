import { FAMILY_MEMBERS } from '../../familyMembers';

export const EVENT_CATS = {
  hoc_tap: {
    label: 'Học tập / Lưu ý',
    icon: '📚',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
    dot: 'bg-indigo-500',
    bar: 'bg-indigo-500',
  },
  lam_viec: {
    label: 'Làm việc',
    icon: '💼',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
    bar: 'bg-slate-500',
  },
  sinh_nhat: {
    label: 'Sinh nhật / Kỷ niệm',
    icon: '🎂',
    badge: 'bg-pink-50 text-pink-700 border-pink-200/70',
    dot: 'bg-pink-500',
    bar: 'bg-pink-500',
  },
  du_lich: {
    label: 'Du lịch / Họp mặt',
    icon: '✈️',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
  },
  viec_chung: {
    label: 'Việc chung',
    icon: '🏡',
    badge: 'bg-sky-50 text-sky-700 border-sky-200/70',
    dot: 'bg-sky-500',
    bar: 'bg-sky-500',
  },
};

export const TKB_TYPES = {
  chinh: {
    label: 'Học chính',
    icon: '🏫',
    card: 'bg-sky-50 border-sky-200/80 text-sky-900',
    pill: 'bg-sky-600 text-white',
    dot: 'bg-sky-500',
    groupTitle: 'text-sky-700',
  },
  them: {
    label: 'Học thêm',
    icon: '✏️',
    card: 'bg-violet-50 border-violet-200/80 text-violet-900',
    pill: 'bg-violet-600 text-white',
    dot: 'bg-violet-500',
    groupTitle: 'text-violet-700',
  },
  khac: {
    label: 'Bổ trợ',
    icon: '🌟',
    card: 'bg-emerald-50 border-emerald-200/80 text-emerald-900',
    pill: 'bg-emerald-600 text-white',
    dot: 'bg-emerald-500',
    groupTitle: 'text-emerald-700',
  },
};

export const TKB_SESSIONS = [
  { key: 'Sáng', label: 'Sáng', icon: '🌅', bg: 'bg-amber-50/60 text-amber-800' },
  { key: 'Chiều', label: 'Chiều', icon: '☀️', bg: 'bg-orange-50/50 text-orange-800' },
  { key: 'Tối', label: 'Tối', icon: '🌙', bg: 'bg-indigo-50/60 text-indigo-800' },
];

export const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const TKB_DAYS = [
  { key: '2', label: 'Thứ 2', short: 'T2' },
  { key: '3', label: 'Thứ 3', short: 'T3' },
  { key: '4', label: 'Thứ 4', short: 'T4' },
  { key: '5', label: 'Thứ 5', short: 'T5' },
  { key: '6', label: 'Thứ 6', short: 'T6' },
  { key: '7', label: 'Thứ 7', short: 'T7' },
  { key: 'CN', label: 'Chủ nhật', short: 'CN' },
];

export const KIDS = ['Tiger', 'Ken'];
export const MEMBER_OPTIONS = ['Cả nhà', ...FAMILY_MEMBERS.map((m) => m.name)];

export function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function formatGroupDate(dateStr, todayStr, tomorrowStr) {
  if (dateStr === todayStr) return 'Hôm nay';
  if (dateStr === tomorrowStr) return 'Ngày mai';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getTodayTkbKey() {
  const g = new Date().getDay();
  return g === 0 ? 'CN' : String(g + 1);
}