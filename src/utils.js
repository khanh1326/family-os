export const PILLARS = [
  { id: 'hoc_tap', label: 'Học tập', color: 'bg-blue-100 text-blue-700' },
  { id: 'tu_lap', label: 'Tự lập', color: 'bg-amber-100 text-amber-800' },
  { id: 'suc_khoe', label: 'Sức khỏe', color: 'bg-emerald-100 text-emerald-700' },
  { id: 'tai_chinh', label: 'Tài chính', color: 'bg-violet-100 text-violet-700' },
  { id: 'gan_ket', label: 'Gắn kết', color: 'bg-rose-100 text-rose-700' },
]
export const AVATARS = ['👨', '👩', '👦', '👧', '🧑', '👶', '👴', '👵', '🐶', '🐱', '⭐', '🚀']
export const toDateKey = (date = new Date()) => {
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().split('T')[0]
}

// Trả về 7 ngày gần nhất (cũ -> mới)
export const getLast7Days = () => {
  const days = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    days.push({
      key: toDateKey(d),
      label: d.toLocaleDateString('vi-VN', { weekday: 'short' }),
      day: d.getDate(),
    })
  }
  return days
}

// Tính chuỗi ngày check-in liên tiếp (Streak) của 1 thành viên
export const calcStreak = (memberId, checkins) => {
  const dates = new Set(
    checkins.filter((c) => c.member_id === memberId).map((c) => c.checkin_date)
  )
  let streak = 0
  const d = new Date()
  // Nếu hôm nay chưa check-in thì bắt đầu đếm từ hôm qua để không bị đứt oan
  if (!dates.has(toDateKey(d))) d.setDate(d.getDate() - 1)
  while (dates.has(toDateKey(d))) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}