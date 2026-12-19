export const FAMILY_MEMBERS = [
  {
    name: 'Ba Khánh',
    role: 'Ba',
    icon: '👨',
    badge: 'bg-blue-100 text-blue-700 border-blue-200',
    avatarBg: 'from-blue-500 to-indigo-600',
  },
  {
    name: 'Mẹ My',
    role: 'Mẹ',
    icon: '👩',
    badge: 'bg-pink-100 text-pink-700 border-pink-200',
    avatarBg: 'from-pink-500 to-rose-500',
  },
  {
    name: 'Tiger',
    role: 'Anh cả (16 tuổi)',
    icon: '🐯',
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
    avatarBg: 'from-amber-500 to-orange-500',
  },
  {
    name: 'Ken',
    role: 'Em út (11 tuổi)',
    icon: '🚀',
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    avatarBg: 'from-emerald-500 to-teal-600',
  },
];

export function getMemberMeta(name) {
  return (
    FAMILY_MEMBERS.find((m) => m.name === name) || {
      name: name || 'Cả nhà',
      role: 'Gia đình',
      icon: '🏡',
      badge: 'bg-slate-100 text-slate-700 border-slate-200',
      avatarBg: 'from-slate-500 to-slate-600',
    }
  );
}