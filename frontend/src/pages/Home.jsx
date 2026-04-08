import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import axios from "axios"

const API = "http://localhost:8000"

const card = {
  background: "#ffffff",
  borderRadius: "12px",
  border: "0.5px solid #e5e5ea",
  padding: "14px 16px",
}

const labelStyle = {
  fontSize: "11px",
  fontWeight: "600",
  color: "#8e8e93",
  letterSpacing: "0.6px",
  textTransform: "uppercase",
  marginBottom: "8px"
}

// ───── 공부 계획 모달 ─────
function StudyPlanModal({ subject, onClose }) {
  const [plan, setPlan] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        const res = await axios.post(`${API}/study-plan`, { subject_id: subject.id })
        setPlan(res.data.plan)
      } catch {
        setPlan("계획 생성에 실패했어요.")
      }
      setLoading(false)
    }
    fetchPlan()
  }, [])

  const saveNote = async () => {
    if (!plan || saving) return
    setSaving(true)
    try {
      await axios.post(`${API}/study-notes`, {
        subject_id: subject.id,
        title: `${subject.name} 공부 계획 (${new Date().toLocaleDateString("ko-KR")})`,
        content: plan,
      })
      setSaved(true)
    } catch {
      alert("저장에 실패했어요.")
    }
    setSaving(false)
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "24px"
    }} onClick={onClose}>
      <div style={{
        background: "#fff", borderRadius: "16px", padding: "24px",
        width: "100%", maxWidth: "480px", maxHeight: "80vh",
        display: "flex", flexDirection: "column",
        boxShadow: "0 8px 32px rgba(0,0,0,0.15)"
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <p style={{ fontSize: "16px", fontWeight: "700", color: "#1c1c1e" }}>{subject.name} 공부 계획</p>
            {subject.exam_date && <p style={{ fontSize: "12px", color: "#8e8e93", marginTop: "2px" }}>시험일: {subject.exam_date}</p>}
          </div>
          <button onClick={onClose} style={{ fontSize: "20px", color: "#8e8e93", background: "none", lineHeight: 1 }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {[100, 85, 90, 75, 95, 80].map((w, i) => (
                <div key={i} style={{
                  height: "13px", borderRadius: "4px", width: `${w}%`,
                  background: "linear-gradient(90deg, #f2f2f7 25%, #e5e5ea 50%, #f2f2f7 75%)",
                  backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite"
                }} />
              ))}
              <p style={{ fontSize: "12px", color: "#8e8e93", marginTop: "8px" }}>패턴 분석 중... ✨</p>
            </div>
          ) : (
            <p style={{ fontSize: "14px", lineHeight: "1.8", color: "#3a3a3c", whiteSpace: "pre-wrap" }}>{plan}</p>
          )}
        </div>
        {!loading && (
          <div style={{ display: "flex", gap: "8px", marginTop: "20px" }}>
            <button onClick={saveNote} disabled={saving || saved} style={{
              flex: 1, padding: "13px", borderRadius: "12px", fontSize: "15px", fontWeight: "600",
              background: saved ? "#34c759" : "#f2f2f7", color: saved ? "#fff" : "#007aff"
            }}>{saved ? "✓ 저장됨" : saving ? "저장 중..." : "메모에 저장"}</button>
            <button onClick={onClose} style={{
              flex: 1, padding: "13px", borderRadius: "12px",
              fontSize: "15px", fontWeight: "600", background: "#007aff", color: "#fff"
            }}>확인</button>
          </div>
        )}
      </div>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
    </div>
  )
}

// ───── 메인 Home ─────
export default function Home() {
  const [todos, setTodos] = useState([])
  const [subjects, setSubjects] = useState([])
  const [habits, setHabits] = useState([])
  const [habitLogs, setHabitLogs] = useState([])
  const [focusLogs, setFocusLogs] = useState([])
  const [briefing, setBriefing] = useState("")
  const [loadingBriefing, setLoadingBriefing] = useState(true)
  const [suggestion, setSuggestion] = useState(null)
  const [timeInsight, setTimeInsight] = useState(null)
  const [planModal, setPlanModal] = useState(null)
  const today = new Date().toISOString().split("T")[0]

  useEffect(() => {
    fetchAll()
    fetchBriefing()
    fetchSuggestion()
    fetchTimeInsight()
  }, [])

  const fetchAll = async () => {
    try {
      const [t, s, h, hl, fl] = await Promise.all([
        axios.get(`${API}/todos`),
        axios.get(`${API}/subjects`),
        axios.get(`${API}/habits`),
        axios.get(`${API}/habit-logs?date=${today}`),
        axios.get(`${API}/focus-logs`),
      ])
      setTodos(t.data)
      setSubjects(s.data)
      setHabits(h.data)
      setHabitLogs(hl.data)
      setFocusLogs(fl.data)
    } catch (e) {}
  }

  const fetchBriefing = async () => {
    try {
      const b = await axios.get(`${API}/briefing`)
      setBriefing(b.data.briefing)
    } catch (e) {
      setBriefing("서버 연결을 확인해주세요.")
    }
    setLoadingBriefing(false)
  }

  const fetchSuggestion = async () => {
    try {
      const res = await axios.get(`${API}/study-suggestion`)
      setSuggestion(res.data)
    } catch (e) {}
  }

  const fetchTimeInsight = async () => {
    try {
      const res = await axios.get(`${API}/time-insight`)
      setTimeInsight(res.data.insight)
    } catch (e) {}
  }

  const toggleTodo = async (todo) => {
    await axios.patch(`${API}/todos/${todo.id}`, { is_done: todo.is_done ? 0 : 1 })
    fetchAll()
  }

  const todayTodos = todos.filter(t => t.due_date === today)
  const remainingTodos = todayTodos.filter(t => !t.is_done).length
  const todayFocusMinutes = focusLogs.filter(f => f.date === today).reduce((sum, f) => sum + (f.duration_minutes || 0), 0)
  const todayFocusHours = (todayFocusMinutes / 60).toFixed(1)
  const habitsDoneToday = habitLogs.filter(l => l.is_done).length
  const habitsTotal = habits.length

  const getDday = (examDate) => {
    if (!examDate) return null
    const diff = Math.ceil((new Date(examDate) - new Date()) / (1000 * 60 * 60 * 24))
    if (diff < 0) return null
    if (diff === 0) return "D-Day"
    return `D-${diff}`
  }

  const nextExam = subjects
    .filter(s => s.exam_date && getDday(s.exam_date))
    .sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date))[0]

  const cardVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: (i) => ({
      opacity: 1, y: 0,
      transition: { delay: i * 0.06, duration: 0.3, ease: [0.4, 0, 0.2, 1] }
    })
  }

  const SkeletonLines = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      {[90, 75, 85].map((w, i) => (
        <div key={i} style={{
          height: "12px", borderRadius: "4px", width: `${w}%`,
          background: "linear-gradient(90deg, #f2f2f7 25%, #e5e5ea 50%, #f2f2f7 75%)",
          backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite"
        }} />
      ))}
    </div>
  )

  return (
    <>
      {planModal && <StudyPlanModal subject={planModal} onClose={() => setPlanModal(null)} />}

      <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>

        {/* 상단 stat cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
          {[
            { label: "남은 할 일", value: remainingTodos, unit: "개" },
            { label: "오늘 공부", value: todayFocusHours, unit: "h" },
            { label: "오늘 습관", value: `${habitsDoneToday}/${habitsTotal}`, unit: "" },
            { label: "다음 시험", value: nextExam ? getDday(nextExam.exam_date) : "-", unit: "" },
          ].map((stat, i) => (
            <motion.div key={stat.label} custom={i} initial="hidden" animate="visible" variants={cardVariants} style={card}>
              <p style={labelStyle}>{stat.label}</p>
              <p style={{ fontSize: "22px", fontWeight: "500", color: "#1c1c1e", letterSpacing: "-0.5px" }}>
                {stat.value}<span style={{ fontSize: "13px", color: "#8e8e93", marginLeft: "2px" }}>{stat.unit}</span>
              </p>
            </motion.div>
          ))}
        </div>

        {/* 오늘 공부 제안 카드 */}
        {suggestion?.suggestion && (
          <motion.div custom={4} initial="hidden" animate="visible" variants={cardVariants}
            style={{ ...card, background: "linear-gradient(135deg, #007aff 0%, #0055cc 100%)", border: "none" }}>
            <p style={{ ...labelStyle, color: "rgba(255,255,255,0.7)" }}>오늘 이건 어때?</p>
            <p style={{ fontSize: "17px", fontWeight: "700", color: "#fff", marginBottom: "6px" }}>
              📚 {suggestion.suggestion}
            </p>
            <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.8)", lineHeight: "1.5" }}>
              {suggestion.reason}
            </p>
          </motion.div>
        )}

        {/* 오늘 브리핑 */}
        <motion.div custom={5} initial="hidden" animate="visible" variants={cardVariants} style={card}>
          <p style={labelStyle}>오늘의 브리핑</p>
          {loadingBriefing ? <SkeletonLines /> : (
            <p style={{ fontSize: "13px", lineHeight: "1.6", color: "#3a3a3c" }}>{briefing}</p>
          )}
        </motion.div>

        {/* 메인 그리드 */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>

          {/* 오늘 할 일 */}
          <motion.div custom={6} initial="hidden" animate="visible" variants={cardVariants} style={card}>
            <p style={labelStyle}>오늘 할 일</p>
            {todayTodos.length === 0 ? (
              <p style={{ fontSize: "13px", color: "#8e8e93" }}>없음</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {todayTodos.slice(0, 4).map(todo => (
                  <div key={todo.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <button onClick={() => toggleTodo(todo)} style={{
                      width: "18px", height: "18px", borderRadius: "50%", flexShrink: 0,
                      border: `1.5px solid ${todo.is_done ? "#007aff" : "#c7c7cc"}`,
                      background: todo.is_done ? "#007aff" : "none",
                      color: "#fff", fontSize: "10px"
                    }}>{todo.is_done ? "✓" : ""}</button>
                    <span style={{
                      fontSize: "13px", flex: 1,
                      color: todo.is_done ? "#8e8e93" : "#1c1c1e",
                      textDecoration: todo.is_done ? "line-through" : "none"
                    }}>{todo.title}</span>
                    {todo.carry_count > 0 && !todo.is_done && (
                      <span style={{ fontSize: "10px", color: "#ff9500", fontWeight: "600", flexShrink: 0 }}>↩{todo.carry_count}</span>
                    )}
                    {todo.priority === "high" && (
                      <span style={{ fontSize: "10px", color: "#ff3b30", fontWeight: "600" }}>긴급</span>
                    )}
                  </div>
                ))}
                {todayTodos.length > 4 && (
                  <p style={{ fontSize: "11px", color: "#8e8e93" }}>+{todayTodos.length - 4}개 더</p>
                )}
              </div>
            )}
          </motion.div>

          {/* 공부 진도 */}
          <motion.div custom={7} initial="hidden" animate="visible" variants={cardVariants} style={card}>
            <p style={labelStyle}>공부 진도</p>
            {subjects.length === 0 ? (
              <p style={{ fontSize: "13px", color: "#8e8e93" }}>과목 없음</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {subjects.slice(0, 3).map((s, i) => {
                  const colors = ["#007aff", "#34c759", "#ff9500"]
                  const dday = getDday(s.exam_date)
                  const totalDays = s.exam_date
                    ? Math.ceil((new Date(s.exam_date) - new Date(s.created_at)) / (1000 * 60 * 60 * 24)) : 100
                  const remainDays = s.exam_date
                    ? Math.ceil((new Date(s.exam_date) - new Date()) / (1000 * 60 * 60 * 24)) : 100
                  const progress = totalDays > 0
                    ? Math.min(100, Math.max(0, Math.round(((totalDays - remainDays) / totalDays) * 100))) : 0
                  return (
                    <div key={s.id}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                        <span style={{ fontSize: "12px", color: "#1c1c1e", flex: 1 }}>{s.name}</span>
                        <button onClick={() => setPlanModal(s)} style={{
                          fontSize: "10px", color: "#007aff", background: "none", padding: "0 4px", marginRight: "4px"
                        }}>✨</button>
                        <span style={{ fontSize: "11px", color: dday && parseInt(dday.replace("D-", "")) <= 7 ? "#ff3b30" : "#8e8e93" }}>
                          {dday || ""}
                        </span>
                      </div>
                      <div style={{ height: "4px", background: "#f2f2f7", borderRadius: "2px" }}>
                        <div style={{
                          height: "100%", borderRadius: "2px",
                          background: colors[i % colors.length],
                          width: `${progress}%`, transition: "width 0.6s ease"
                        }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </motion.div>

          {/* 이번 주 습관 */}
          <motion.div custom={8} initial="hidden" animate="visible" variants={cardVariants} style={card}>
            <p style={labelStyle}>이번 주 습관</p>
            {habits.length === 0 ? (
              <p style={{ fontSize: "13px", color: "#8e8e93" }}>습관 없음</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {habits.slice(0, 4).map(habit => {
                  const done = habitLogs.find(l => l.habit_id === habit.id && l.is_done)
                  return (
                    <div key={habit.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div style={{
                        width: "8px", height: "8px", borderRadius: "50%", flexShrink: 0,
                        background: done ? "#34c759" : "#e5e5ea"
                      }} />
                      <span style={{ fontSize: "13px", color: done ? "#8e8e93" : "#1c1c1e" }}>{habit.title}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </motion.div>

          {/* 시험 일정 */}
          <motion.div custom={9} initial="hidden" animate="visible" variants={cardVariants} style={card}>
            <p style={labelStyle}>시험 일정</p>
            {subjects.filter(s => getDday(s.exam_date)).length === 0 ? (
              <p style={{ fontSize: "13px", color: "#8e8e93" }}>없음</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {subjects.filter(s => getDday(s.exam_date)).slice(0, 3).map(s => (
                  <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "13px", color: "#1c1c1e" }}>{s.name}</span>
                    <span style={{
                      fontSize: "12px", fontWeight: "600",
                      color: parseInt((getDday(s.exam_date) || "").replace("D-", "")) <= 7 ? "#ff3b30" : "#007aff"
                    }}>{getDday(s.exam_date)}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* 시간대 분석 카드 */}
        {timeInsight && (
          <motion.div custom={10} initial="hidden" animate="visible" variants={cardVariants} style={card}>
            <p style={labelStyle}>나의 공부 패턴</p>
            <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: "13px", color: "#3a3a3c", lineHeight: "1.7" }}>
                  {timeInsight.best_label}({timeInsight.best_hour}시)에 가장 집중을 잘 해.
                  {timeInsight.best_weekday && ` ${timeInsight.best_weekday}요일`}에 공부를 제일 많이 하고 있어.
                </p>
                <p style={{ fontSize: "12px", color: "#8e8e93", marginTop: "6px" }}>
                  총 {timeInsight.total_sessions}번 집중 세션 기록됨
                </p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: "100px" }}>
                {timeInsight.top_hours.map((h, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ fontSize: "10px", color: "#8e8e93", width: "28px", flexShrink: 0 }}>{h.label}</span>
                    <div style={{ flex: 1, height: "6px", background: "#f2f2f7", borderRadius: "3px" }}>
                      <div style={{
                        height: "100%", borderRadius: "3px",
                        background: i === 0 ? "#007aff" : i === 1 ? "#34c759" : "#ff9500",
                        width: `${Math.round((h.count / timeInsight.top_hours[0].count) * 100)}%`
                      }} />
                    </div>
                    <span style={{ fontSize: "10px", color: "#8e8e93", width: "20px", textAlign: "right" }}>{h.count}회</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        <style>{`
          @keyframes shimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `}</style>
      </div>
    </>
  )
}