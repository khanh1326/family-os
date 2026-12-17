import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from './supabaseClient'
import { PILLARS, AVATARS, toDateKey, getLast7Days, calcStreak } from './utils'
import {
  Home, CheckCircle2, Circle, BarChart3, Gift, Plus, Sparkles,
  Trophy, Heart, Trash2, Check, X, Pencil, UserPlus,
} from 'lucide-react'
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
} from 'recharts'

const TABS = [
  { id: 'dashboard', label: 'Trang chủ', icon: Home },
  { id: 'checkin', label: 'Check-in', icon: CheckCircle2 },
  { id: 'progress', label: 'Tiến bộ', icon: BarChart3 },
  { id: 'rewards', label: 'Đổi thưởng', icon: Gift },
]

// Component dùng chung: Thanh chọn thành viên
function MemberTabs({ members, selectedId, onSelect, showPoints = false }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {members.map((m) => (
        <button
          key={m.id}
          onClick={() => onSelect(m.id)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition ${
            selectedId === m.id
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>{m.avatar}</span>
          <span>{m.name}</span>
          {showPoints && <span className="text-[10px] opacity-80">({m.total_points || 0}đ)</span>}
        </button>
      ))}
    </div>
  )
}

// Component dùng chung: Khung Modal
function Modal({ title, onClose, onSubmit, children }) {
  return (
    <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
      <form onSubmit={onSubmit} className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-base">{title}</h3>
          <button type="button" onClick={onClose}>
            <X size={18} className="text-slate-400" />
          </button>
        </div>
        {children}
      </form>
    </div>
  )
}

export default function App() {
  const todayStr = useMemo(() => toDateKey(), [])
  const last7Days = useMemo(() => getLast7Days(), [])

  const [activeTab, setActiveTab] = useState('dashboard')
  const [members, setMembers] = useState([])
  const [goals, setGoals] = useState([])
  const [checkins, setCheckins] = useState([])
  const [rewards, setRewards] = useState([])
  const [redemptions, setRedemptions] = useState([])
  const [logs, setLogs] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)

  // Trạng thái 4 modal
  const [memberModal, setMemberModal] = useState(null) // null | { id?, name, avatar }
  const [goalModal, setGoalModal] = useState(null) // null | { id?, title, pillar, points, target_type }
  const [rewardModal, setRewardModal] = useState(null) // null | { title, cost_points }
  const [logModal, setLogModal] = useState(null) // null | ''

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const [m, g, c, r, red, l] = await Promise.all([
      supabase.from('members').select('*').order('created_at', { ascending: true }),
      supabase.from('goals').select('*').eq('is_active', true).order('created_at', { ascending: true }),
      supabase.from('checkins').select('*'),
      supabase.from('rewards').select('*').order('cost_points', { ascending: true }),
      supabase.from('reward_redemptions').select('*').order('created_at', { ascending: false }).limit(20),
      supabase.from('family_logs').select('*').order('created_at', { ascending: false }).limit(10),
    ])

    if (m.data) {
      setMembers(m.data)
      setSelectedId((prev) =>
        prev && m.data.some((x) => x.id === prev) ? prev : m.data[0]?.id || null
      )
    }
    if (g.data) setGoals(g.data)
    if (c.data) setCheckins(c.data)
    if (r.data) setRewards(r.data)
    if (red.data) setRedemptions(red.data)
    if (l.data) setLogs(l.data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  // --- Dữ liệu tính sẵn bằng useMemo ---
  const selectedMember = useMemo(() => members.find((m) => m.id === selectedId), [members, selectedId])
  const memberGoals = useMemo(() => goals.filter((g) => g.member_id === selectedId), [goals, selectedId])
  const radarData = useMemo(() => {
    if (!selectedId) return []
    return PILLARS.map((p) => {
      const pGoalIds = new Set(goals.filter((g) => g.member_id === selectedId && g.pillar === p.id).map((g) => g.id))
      const done = checkins.filter((c) => c.member_id === selectedId && pGoalIds.has(c.goal_id) && c.status === 'done').length
      return { pillar: p.label, score: done * 10 }
    })
  }, [selectedId, goals, checkins])

  // --- Các hàm xử lý CRUD ---
 const saveMember = async (e) => {
  e.preventDefault()
  if (!memberModal?.name.trim()) return
  const payload = { name: memberModal.name.trim(), avatar: memberModal.avatar }

  const res = memberModal.id
    ? await supabase.from('members').update(payload).eq('id', memberModal.id)
    : await supabase.from('members').insert({ ...payload, total_points: 0 })

  if (res.error) {
    alert('Lỗi lưu thành viên: ' + res.error.message)
    console.error(res.error)
    return
  }
  setMemberModal(null)
  fetchAll()
}

  const deleteMember = async (e, m) => {
    e.stopPropagation()
    if (!window.confirm(`Xóa thành viên "${m.name}"?`)) return
    await supabase.from('members').delete().eq('id', m.id)
    fetchAll()
  }

  const saveGoal = async (e) => {
    e.preventDefault()
    if (!goalModal?.title.trim() || !selectedId) return
    const payload = {
      title: goalModal.title.trim(),
      pillar: goalModal.pillar,
      points: Number(goalModal.points) || 10,
      target_type: goalModal.target_type,
    }
    if (goalModal.id) {
      await supabase.from('goals').update(payload).eq('id', goalModal.id)
    } else {
      await supabase.from('goals').insert({ ...payload, member_id: selectedId, is_active: true })
    }
    setGoalModal(null)
    fetchAll()
  }

  const deleteGoal = async (e, id) => {
    e.stopPropagation()
    if (!window.confirm('Xóa mục tiêu này?')) return
    await supabase.from('goals').delete().eq('id', id)
    fetchAll()
  }

  const toggleCheckin = async (goal) => {
    const existing = checkins.find((c) => c.goal_id === goal.id && c.checkin_date === todayStr)
    const member = members.find((m) => m.id === goal.member_id)
    if (!member) return

    if (existing) {
      await Promise.all([
        supabase.from('checkins').delete().eq('id', existing.id),
        supabase.from('members').update({ total_points: Math.max(0, (member.total_points || 0) - existing.points_earned) }).eq('id', member.id),
      ])
    } else {
      await Promise.all([
        supabase.from('checkins').insert({ goal_id: goal.id, member_id: goal.member_id, checkin_date: todayStr, status: 'done', points_earned: goal.points }),
        supabase.from('members').update({ total_points: (member.total_points || 0) + goal.points }).eq('id', member.id),
      ])
    }
    fetchAll()
  }

  const saveReward = async (e) => {
    e.preventDefault()
    if (!rewardModal?.title.trim()) return
    await supabase.from('rewards').insert({ title: rewardModal.title.trim(), cost_points: Number(rewardModal.cost_points) || 50 })
    setRewardModal(null)
    fetchAll()
  }

  const redeemReward = async (r) => {
    if (!selectedMember) return
    if ((selectedMember.total_points || 0) < r.cost_points) return alert(`${selectedMember.name} chưa đủ điểm!`)
    if (!window.confirm(`Dùng ${r.cost_points}đ của ${selectedMember.name} đổi "${r.title}"?`)) return
    await Promise.all([
      supabase.from('reward_redemptions').insert({ reward_id: r.id, member_id: selectedMember.id, points_spent: r.cost_points, status: 'pending' }),
      supabase.from('members').update({ total_points: (selectedMember.total_points || 0) - r.cost_points }).eq('id', selectedMember.id),
    ])
    fetchAll()
  }

  const approveRedemption = async (id) => {
    await supabase.from('reward_redemptions').update({ status: 'approved' }).eq('id', id)
    fetchAll()
  }

  const saveLog = async (e) => {
    e.preventDefault()
    if (!logModal?.trim()) return
    await supabase.from('family_logs').insert({ content: logModal.trim(), log_type: 'praise' })
    setLogModal(null)
    fetchAll()
  }

  if (loading && members.length === 0) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-semibold">Đang tải Family OS...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black">F</span>
            <div>
              <h1 className="font-extrabold text-base leading-tight">Family OS</h1>
              <p className="text-[11px] text-slate-500">Hôm nay: {todayStr}</p>
            </div>
          </div>
          <button
            onClick={() => setLogModal('')}
            className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-1.5 rounded-xl text-xs font-bold transition"
          >
            <Heart size={14} /> Gửi lời khen
          </button>
        </div>
        <nav className="max-w-4xl mx-auto px-4 flex gap-2 pb-2 overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeTab === id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5 space-y-5">
        {/* TAB 1: TRANG CHỦ */}
        {activeTab === 'dashboard' && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm text-slate-700">Thành viên ({members.length})</h2>
              <button
                onClick={() => setMemberModal({ name: '', avatar: '👦' })}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                <UserPlus size={14} /> Thêm thành viên
              </button>
            </div>

            {members.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                Chưa có thành viên nào. Bấm <strong>&ldquo;Thêm thành viên&rdquo;</strong> để bắt đầu!
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {members.map((m) => {
                  const total = goals.filter((g) => g.member_id === m.id).length
                  const done = checkins.filter((c) => c.member_id === m.id && c.checkin_date === todayStr).length
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0
                  return (
                    <div
                      key={m.id}
                      onClick={() => { setSelectedId(m.id); setActiveTab('checkin') }}
                      className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-indigo-400 cursor-pointer transition relative group"
                    >
                      <div className="absolute top-2 right-2 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition">
                        <button onClick={(e) => { e.stopPropagation(); setMemberModal({ id: m.id, name: m.name, avatar: m.avatar || '👦' }) }} className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-indigo-600"><Pencil size={12} /></button>
                        <button onClick={(e) => deleteMember(e, m)} className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-rose-600"><Trash2 size={12} /></button>
                      </div>
                      <div className="text-3xl mb-2">{m.avatar}</div>
                      <div className="font-extrabold text-sm truncate pr-10">{m.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                        <Trophy size={12} className="text-amber-500" /> {m.total_points || 0} điểm
                      </div>
                      <div className="text-[11px] font-bold text-orange-600 mt-0.5">
                        🔥 {calcStreak(m.id, checkins)} ngày liên tiếp
                      </div>
                      <div className="mt-3">
                        <div className="flex justify-between text-[11px] font-bold mb-1">
                          <span>Hôm nay</span><span className="text-indigo-600">{pct}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
              <h2 className="font-extrabold text-sm flex items-center gap-1.5">
                <Sparkles size={16} className="text-amber-500" /> Góc gắn kết gần đây
              </h2>
              {logs.length === 0 ? (
                <p className="text-xs text-slate-400">Chưa có lời khen nào.</p>
              ) : (
                logs.map((l) => (
                  <div key={l.id} className="bg-rose-50/70 border border-rose-100 rounded-xl px-3 py-2 text-xs text-slate-700">{l.content}</div>
                ))
              )}
            </div>
          </>
        )}

        {/* TAB 2: CHECK-IN */}
        {activeTab === 'checkin' && (
          <div className="space-y-4">
            <MemberTabs members={members} selectedId={selectedId} onSelect={setSelectedId} />
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-extrabold text-sm">Mục tiêu của {selectedMember?.name || '...'}</h2>
                  <p className="text-[11px] text-slate-500">Đang có: <strong className="text-amber-600">{selectedMember?.total_points || 0} điểm</strong></p>
                </div>
                <button
                  disabled={!selectedId}
                  onClick={() => setGoalModal({ title: '', pillar: 'hoc_tap', points: 10, target_type: 'daily' })}
                  className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  <Plus size={14} /> Thêm mục tiêu
                </button>
              </div>
              {memberGoals.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">Chưa có mục tiêu nào.</div>
              ) : (
                <div className="space-y-2">
                  {memberGoals.map((g) => {
                    const done = checkins.some((c) => c.goal_id === g.id && c.checkin_date === todayStr)
                    const pillar = PILLARS.find((p) => p.id === g.pillar)
                    return (
                      <div
                        key={g.id}
                        onClick={() => toggleCheckin(g)}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                          done ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {done ? <CheckCircle2 size={22} className="text-emerald-600 shrink-0" /> : <Circle size={22} className="text-slate-300 shrink-0" />}
                          <div className="min-w-0">
                            <div className={`text-sm font-bold truncate ${done ? 'line-through text-slate-500' : ''}`}>{g.title}</div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pillar?.color}`}>{pillar?.label}</span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600">
                                {g.target_type === 'weekly' ? 'Hằng tuần' : 'Hằng ngày'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-xs font-black text-amber-600 mr-1">+{g.points}đ</span>
                          <button onClick={(e) => { e.stopPropagation(); setGoalModal({ id: g.id, title: g.title, pillar: g.pillar, points: g.points, target_type: g.target_type || 'daily' }) }} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"><Pencil size={14} /></button>
                          <button onClick={(e) => deleteGoal(e, g.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: TIẾN BỘ */}
        {activeTab === 'progress' && (
          <div className="space-y-4">
            <MemberTabs members={members} selectedId={selectedId} onSelect={setSelectedId} />
            <div className="bg-white rounded-2xl p-5 border border-slate-200">
              <h2 className="font-extrabold text-sm mb-1">Biểu đồ 5 trụ cột — {selectedMember?.name}</h2>
              <p className="text-xs text-slate-500 mb-3">Tổng hợp điểm từ các lượt check-in đã hoàn thành</p>
              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="pillar" tick={{ fontSize: 12, fontWeight: 700 }} />
                    <PolarRadiusAxis />
                    <Radar name={selectedMember?.name} dataKey="score" stroke="#4f46e5" fill="#6366f1" fillOpacity={0.45} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200">
              <h3 className="font-extrabold text-sm mb-3">Lịch sử 7 ngày — {selectedMember?.name}</h3>
              <div className="grid grid-cols-7 gap-2 text-center">
                {last7Days.map((d) => {
                  const count = checkins.filter((c) => c.member_id === selectedId && c.checkin_date === d.key).length
                  return (
                    <div key={d.key} className={`p-2 rounded-xl border text-xs ${count > 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-bold' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                      <div className="text-[10px]">{d.label}</div>
                      <div className="text-sm font-black">{d.day}</div>
                      <div className="text-[10px] mt-0.5">{count > 0 ? `${count} việc` : '-'}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ĐỔI THƯỞNG */}
        {activeTab === 'rewards' && (
          <div className="space-y-4">
            <MemberTabs members={members} selectedId={selectedId} onSelect={setSelectedId} showPoints />
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-extrabold text-sm">Cửa hàng phần thưởng</h2>
                  <p className="text-[11px] text-slate-500">Đang chọn: <strong>{selectedMember?.name}</strong> ({selectedMember?.total_points || 0}đ)</p>
                </div>
                <button
                  onClick={() => setRewardModal({ title: '', cost_points: 100 })}
                  className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  <Plus size={14} /> Thêm quà
                </button>
              </div>
              {rewards.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">Chưa có phần thưởng nào.</div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {rewards.map((r) => {
                    const ok = (selectedMember?.total_points || 0) >= r.cost_points
                    return (
                      <div key={r.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                        <div>
                          <div className="font-bold text-sm">{r.title}</div>
                          <div className="text-xs font-black text-amber-600">{r.cost_points} điểm</div>
                        </div>
                        <button onClick={() => redeemReward(r)} disabled={!ok} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${ok ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
                          Đổi quà
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            {redemptions.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                <h3 className="font-extrabold text-sm">Lịch sử đổi thưởng</h3>
                {redemptions.map((item) => {
                  const m = members.find((x) => x.id === item.member_id)
                  const r = rewards.find((x) => x.id === item.reward_id)
                  return (
                    <div key={item.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div><strong>{m?.name || 'Thành viên'}</strong> đổi <span className="font-semibold text-indigo-700">{r?.title || 'Quà'}</span> (-{item.points_spent}đ)</div>
                      {item.status === 'pending' ? (
                        <button onClick={() => approveRedemption(item.id)} className="flex items-center gap-1 bg-emerald-600 text-white px-2.5 py-1 rounded-lg font-bold"><Check size={12} /> Duyệt</button>
                      ) : (
                        <span className="text-emerald-600 font-bold">Đã duyệt</span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      {memberModal && (
        <Modal title={memberModal.id ? 'Sửa thành viên' : 'Thêm thành viên'} onClose={() => setMemberModal(null)} onSubmit={saveMember}>
          <input type="text" required autoFocus placeholder="Tên thành viên..." value={memberModal.name} onChange={(e) => setMemberModal({ ...memberModal, name: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-indigo-500" />
          <div className="grid grid-cols-6 gap-2">
            {AVATARS.map((emo) => (
              <button key={emo} type="button" onClick={() => setMemberModal({ ...memberModal, avatar: emo })} className={`text-2xl py-1.5 rounded-xl border ${memberModal.avatar === emo ? 'bg-indigo-50 border-indigo-500' : 'bg-slate-50 border-slate-200'}`}>{emo}</button>
            ))}
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-2.5 rounded-xl text-sm">Lưu</button>
        </Modal>
      )}

      {goalModal && (
        <Modal title={goalModal.id ? 'Sửa mục tiêu' : 'Thêm mục tiêu'} onClose={() => setGoalModal(null)} onSubmit={saveGoal}>
          <input type="text" required autoFocus placeholder="Tên mục tiêu..." value={goalModal.title} onChange={(e) => setGoalModal({ ...goalModal, title: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-indigo-500" />
          <div className="grid grid-cols-2 gap-3">
            <select value={goalModal.pillar} onChange={(e) => setGoalModal({ ...goalModal, pillar: e.target.value })} className="border border-slate-300 rounded-xl px-2.5 py-2 text-sm bg-white">
              {PILLARS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <input type="number" min="1" value={goalModal.points} onChange={(e) => setGoalModal({ ...goalModal, points: e.target.value })} className="border border-slate-300 rounded-xl px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[{ id: 'daily', label: 'Hằng ngày' }, { id: 'weekly', label: 'Hằng tuần' }].map((t) => (
              <button key={t.id} type="button" onClick={() => setGoalModal({ ...goalModal, target_type: t.id })} className={`py-2 rounded-xl text-xs font-bold border ${goalModal.target_type === t.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{t.label}</button>
            ))}
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-2.5 rounded-xl text-sm">Lưu</button>
        </Modal>
      )}

      {rewardModal && (
        <Modal title="Thêm phần thưởng" onClose={() => setRewardModal(null)} onSubmit={saveReward}>
          <input type="text" required autoFocus placeholder="VD: Chọn món tối Chủ nhật" value={rewardModal.title} onChange={(e) => setRewardModal({ ...rewardModal, title: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-amber-500" />
          <input type="number" min="1" value={rewardModal.cost_points} onChange={(e) => setRewardModal({ ...rewardModal, cost_points: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm" />
          <button type="submit" className="w-full bg-amber-500 text-white font-bold py-2.5 rounded-xl text-sm">Lưu</button>
        </Modal>
      )}

      {logModal !== null && (
        <Modal title="Gửi lời khen gia đình" onClose={() => setLogModal(null)} onSubmit={saveLog}>
          <textarea required autoFocus rows={3} placeholder="VD: Hôm nay em út tự giác soạn cặp!" value={logModal} onChange={(e) => setLogModal(e.target.value)} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
          <button type="submit" className="w-full bg-rose-600 text-white font-bold py-2.5 rounded-xl text-sm">Đăng lời khen</button>
        </Modal>
      )}
    </div>
  )
}