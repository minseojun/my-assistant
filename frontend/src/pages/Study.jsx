import { useState, useEffect, useRef } from "react"
import axios from "axios"

const API = "http://localhost:8000"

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
        setPlan("계획 생성에 실패했어요. 다시 시도해줘.")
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

// ───── 메모 상세 모달 ─────
function NoteDetailModal({ note, onClose, onDelete }) {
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
          <div style={{ flex: 1, paddingRight: "12px" }}>
            <p style={{ fontSize: "15px", fontWeight: "700", color: "#1c1c1e" }}>{note.title}</p>
            <p style={{ fontSize: "11px", color: "#8e8e93", marginTop: "4px" }}>
              {new Date(note.created_at).toLocaleDateString("ko-KR")}
            </p>
          </div>
          <button onClick={onClose} style={{ fontSize: "20px", color: "#8e8e93", background: "none", lineHeight: 1 }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          <p style={{ fontSize: "14px", lineHeight: "1.8", color: "#3a3a3c", whiteSpace: "pre-wrap" }}>{note.content}</p>
        </div>
        <div style={{ display: "flex", gap: "8px", marginTop: "20px" }}>
          <button onClick={() => onDelete(note.id)} style={{
            flex: 1, padding: "13px", borderRadius: "12px", fontSize: "15px", fontWeight: "600",
            background: "#fff5f5", color: "#ff3b30", border: "1px solid #ffd5d3"
          }}>삭제</button>
          <button onClick={onClose} style={{
            flex: 1, padding: "13px", borderRadius: "12px",
            fontSize: "15px", fontWeight: "600", background: "#007aff", color: "#fff"
          }}>닫기</button>
        </div>
      </div>
    </div>
  )
}

// ───── 자가평가 팝업 ─────
function SelfEvalModal({ subjectName, onClose, onSubmit }) {
  const [score, setScore] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [reviewCount, setReviewCount] = useState(0)

  const handleSubmit = async () => {
    if (score === null) return
    const count = await onSubmit(score)
    setReviewCount(count)
    setSubmitted(true)
  }

  const scoreLabels = ["", "많이 어려웠어", "좀 어려웠어", "보통이었어", "잘 됐어", "완벽했어!"]
  const scoreColors = ["", "#ff3b30", "#ff9500", "#ffcc00", "#34c759", "#007aff"]

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.5)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "24px"
    }}>
      <div style={{
        background: "#fff", borderRadius: "20px", padding: "28px",
        width: "100%", maxWidth: "360px",
        boxShadow: "0 12px 40px rgba(0,0,0,0.2)",
        textAlign: "center"
      }}>
        {!submitted ? (
          <>
            <p style={{ fontSize: "28px", marginBottom: "8px" }}>🎯</p>
            <p style={{ fontSize: "18px", fontWeight: "700", color: "#1c1c1e", marginBottom: "6px" }}>
              25분 집중 완료!
            </p>
            <p style={{ fontSize: "14px", color: "#8e8e93", marginBottom: "28px" }}>
              {subjectName ? `${subjectName} 공부` : "공부"} 얼마나 이해됐어?
            </p>

            {/* 점수 버튼 */}
            <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginBottom: "20px" }}>
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} onClick={() => setScore(n)} style={{
                  width: "44px", height: "44px", borderRadius: "50%",
                  border: `2px solid ${score === n ? scoreColors[n] : "#e5e5ea"}`,
                  background: score === n ? scoreColors[n] : "#fff",
                  color: score === n ? "#fff" : "#1c1c1e",
                  fontSize: "16px", fontWeight: "700",
                  transition: "all 0.15s ease"
                }}>{n}</button>
              ))}
            </div>

            {score && (
              <p style={{ fontSize: "13px", color: scoreColors[score], fontWeight: "600", marginBottom: "20px" }}>
                {scoreLabels[score]}
              </p>
            )}

            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={onClose} style={{
                flex: 1, padding: "12px", borderRadius: "12px",
                fontSize: "15px", background: "#f2f2f7", color: "#8e8e93"
              }}>건너뛰기</button>
              <button onClick={handleSubmit} disabled={score === null} style={{
                flex: 1, padding: "12px", borderRadius: "12px",
                fontSize: "15px", fontWeight: "600",
                background: score ? "#007aff" : "#e5e5ea",
                color: score ? "#fff" : "#8e8e93"
              }}>확인</button>
            </div>
          </>
        ) : (
          <>
            <p style={{ fontSize: "36px", marginBottom: "12px" }}>
              {score >= 4 ? "🌟" : score === 3 ? "📚" : "🔁"}
            </p>
            <p style={{ fontSize: "17px", fontWeight: "700", color: "#1c1c1e", marginBottom: "10px" }}>
              {score >= 4 ? "잘하고 있어!" : score === 3 ? "꾸준히 하면 돼!" : "복습이 필요해!"}
            </p>
            {reviewCount > 0 ? (
              <p style={{ fontSize: "14px", color: "#8e8e93", lineHeight: "1.6", marginBottom: "24px" }}>
                에빙하우스 복습 할 일 {reviewCount}개를 자동으로 추가했어.
                (1일, 3일, 7일 후)
              </p>
            ) : (
              <p style={{ fontSize: "14px", color: "#8e8e93", marginBottom: "24px" }}>
                이해도가 높아서 복습 할 일을 추가하지 않았어. 계속 잘 해봐!
              </p>
            )}
            <button onClick={onClose} style={{
              width: "100%", padding: "14px", borderRadius: "12px",
              fontSize: "15px", fontWeight: "600", background: "#007aff", color: "#fff"
            }}>확인</button>
          </>
        )}
      </div>
    </div>
  )
}

// ───── 메인 Study ─────
export default function Study() {
  const [subjects, setSubjects] = useState([])
  const [notes, setNotes] = useState([])
  const [tab, setTab] = useState("subjects")
  const [showAdd, setShowAdd] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editData, setEditData] = useState({})
  const [planModal, setPlanModal] = useState(null)
  const [noteModal, setNoteModal] = useState(null)
  const [evalModal, setEvalModal] = useState(false) // 자가평가 팝업
  const [newSubject, setNewSubject] = useState({
    name: "", exam_date: "", exam_range: "",
    study_method: "", materials: "", weekly_goal_hours: 0
  })
  const [timer, setTimer] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerSubject, setTimerSubject] = useState("")
  const [timerStarted, setTimerStarted] = useState(null)
  const intervalRef = useRef(null)

  useEffect(() => { fetchSubjects(); fetchNotes() }, [])

  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current)
            setTimerRunning(false)
            saveFocusLog()
            setEvalModal(true) // ✅ 타이머 완료 시 자가평가 팝업
            return 25 * 60
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [timerRunning])

  const fetchSubjects = async () => {
    const res = await axios.get(`${API}/subjects`)
    setSubjects(res.data)
  }

  const fetchNotes = async (subjectId = null) => {
    const url = subjectId ? `${API}/study-notes?subject_id=${subjectId}` : `${API}/study-notes`
    const res = await axios.get(url)
    setNotes(res.data)
  }

  const deleteNote = async (id) => {
    await axios.delete(`${API}/study-notes/${id}`)
    setNoteModal(null)
    fetchNotes(selectedSubject?.id || null)
  }

  const addSubject = async () => {
    if (!newSubject.name.trim()) return
    await axios.post(`${API}/subjects`, newSubject)
    setShowAdd(false)
    setNewSubject({ name: "", exam_date: "", exam_range: "", study_method: "", materials: "", weekly_goal_hours: 0 })
    fetchSubjects()
  }

  const saveFocusLog = async () => {
    if (!timerSubject) return
    await axios.post(`${API}/focus-logs`, {
      subject_id: timerSubject,
      duration_minutes: 25,
      started_at: timerStarted,
      date: new Date().toISOString().split("T")[0]
    })
  }

  // ✅ 자가평가 제출 → 에빙하우스 복습 할 일 생성
  const handleEvalSubmit = async (score) => {
    if (score >= 4) return 0 // 4~5점은 복습 불필요

    const subject = subjects.find(s => s.id === timerSubject)
    const subjectName = subject?.name || "공부 내용"
    const today = new Date()
    const intervals = score <= 2 ? [1, 3, 7] : [3, 7] // 1~2점은 3개, 3점은 2개
    let count = 0

    for (const days of intervals) {
      const dueDate = new Date(today)
      dueDate.setDate(dueDate.getDate() + days)
      const dueDateStr = dueDate.toISOString().split("T")[0]

      await axios.post(`${API}/todos`, {
        title: `[복습] ${subjectName} - ${days}일 후 복습`,
        due_date: dueDateStr,
        priority: days === 1 ? "high" : "normal",
      })
      count++
    }
    return count
  }

  const startTimer = () => {
    setTimerStarted(new Date().toISOString())
    setTimerRunning(true)
  }

  const saveEdit = async () => {
    await axios.patch(`${API}/subjects/${selectedSubject.id}`, editData)
    setSelectedSubject(editData)
    setEditing(false)
    fetchSubjects()
  }

  const deleteSubject = async () => {
    if (!window.confirm(`"${selectedSubject.name}" 과목을 삭제할까요?`)) return
    await axios.delete(`${API}/subjects/${selectedSubject.id}`)
    setSelectedSubject(null)
    fetchSubjects()
  }

  const openSubject = (s) => {
    setSelectedSubject(s)
    setEditData({ ...s })
    setEditing(false)
    fetchNotes(s.id)
  }

  const getDday = (examDate) => {
    if (!examDate) return null
    const diff = Math.ceil((new Date(examDate) - new Date()) / (1000 * 60 * 60 * 24))
    if (diff < 0) return "종료"
    if (diff === 0) return "D-Day"
    return `D-${diff}`
  }

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0")
    const s = String(sec % 60).padStart(2, "0")
    return `${m}:${s}`
  }

  const currentSubjectName = subjects.find(s => s.id === timerSubject)?.name || ""

  // 과목 상세 화면
  if (selectedSubject) {
    const subjectNotes = notes.filter(n => n.subject_id === selectedSubject.id)
    return (
      <>
        {planModal && <StudyPlanModal subject={planModal} onClose={() => { setPlanModal(null); fetchNotes(selectedSubject.id) }} />}
        {noteModal && <NoteDetailModal note={noteModal} onClose={() => setNoteModal(null)} onDelete={deleteNote} />}

        <div style={{ padding: "60px 24px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px" }}>
            <button onClick={() => setSelectedSubject(null)} style={{ background: "none", color: "#007aff", fontSize: "15px" }}>← 뒤로</button>
            <div style={{ display: "flex", gap: "16px" }}>
              <button onClick={() => setEditing(!editing)} style={{ background: "none", color: "#007aff", fontSize: "15px" }}>
                {editing ? "취소" : "수정"}
              </button>
              <button onClick={deleteSubject} style={{ background: "none", color: "#ff3b30", fontSize: "15px" }}>삭제</button>
            </div>
          </div>

          {editing ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {[
                { key: "name", label: "과목명", type: "text" },
                { key: "exam_date", label: "시험 날짜", type: "date" },
                { key: "exam_range", label: "시험 범위", type: "text" },
                { key: "study_method", label: "공부 방법", type: "text" },
                { key: "materials", label: "참고 자료", type: "text" },
              ].map(field => (
                <div key={field.key} style={{ borderBottom: "1px solid #e5e5ea", paddingBottom: "12px" }}>
                  <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "8px" }}>{field.label}</p>
                  <input
                    type={field.type}
                    value={editData[field.key] || ""}
                    onChange={e => setEditData({ ...editData, [field.key]: e.target.value })}
                    style={{ width: "100%", fontSize: "15px", background: "none", color: "#1c1c1e" }}
                  />
                </div>
              ))}
              <div style={{ borderBottom: "1px solid #e5e5ea", paddingBottom: "12px" }}>
                <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "8px" }}>주간 목표 시간</p>
                <input
                  type="number"
                  value={editData.weekly_goal_hours || 0}
                  onChange={e => setEditData({ ...editData, weekly_goal_hours: e.target.value })}
                  style={{ width: "100%", fontSize: "15px", background: "none", color: "#1c1c1e" }}
                />
              </div>
              <button onClick={saveEdit} style={{
                width: "100%", padding: "14px", background: "#007aff", color: "#fff",
                borderRadius: "12px", fontSize: "15px", fontWeight: "600"
              }}>저장</button>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <h1 style={{ fontSize: "26px", fontWeight: "700", letterSpacing: "-0.5px" }}>{selectedSubject.name}</h1>
                  {getDday(selectedSubject.exam_date) && (
                    <span style={{
                      fontSize: "13px", fontWeight: "600",
                      color: parseInt((getDday(selectedSubject.exam_date) || "").replace("D-", "")) <= 7 ? "#ff3b30" : "#007aff"
                    }}>{getDday(selectedSubject.exam_date)}</span>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column" }}>
                {[
                  { label: "시험 날짜", value: selectedSubject.exam_date },
                  { label: "시험 범위", value: selectedSubject.exam_range },
                  { label: "공부 방법", value: selectedSubject.study_method },
                  { label: "참고 자료", value: selectedSubject.materials },
                  { label: "주간 목표", value: selectedSubject.weekly_goal_hours > 0 ? `${selectedSubject.weekly_goal_hours}시간` : null },
                ].filter(item => item.value).map(item => (
                  <div key={item.label} style={{ paddingBottom: "16px", marginBottom: "16px", borderBottom: "1px solid #f2f2f7" }}>
                    <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "6px" }}>{item.label}</p>
                    <p style={{ fontSize: "15px", color: "#1c1c1e" }}>{item.value}</p>
                  </div>
                ))}
              </div>

              {subjectNotes.length > 0 && (
                <div style={{ marginBottom: "16px" }}>
                  <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "12px" }}>저장된 계획 메모</p>
                  {subjectNotes.map(note => (
                    <div key={note.id} onClick={() => setNoteModal(note)} style={{
                      padding: "12px 14px", background: "#f9f9fb",
                      borderRadius: "10px", marginBottom: "8px",
                      cursor: "pointer", border: "1px solid #e5e5ea"
                    }}>
                      <p style={{ fontSize: "13px", fontWeight: "500", color: "#1c1c1e" }}>{note.title}</p>
                      <p style={{ fontSize: "11px", color: "#8e8e93", marginTop: "3px" }}>{note.content.slice(0, 50)}...</p>
                    </div>
                  ))}
                </div>
              )}

              <button onClick={() => setPlanModal(selectedSubject)} style={{
                width: "100%", marginTop: "4px", padding: "14px",
                background: "#f2f2f7", color: "#007aff", borderRadius: "12px",
                fontSize: "15px", fontWeight: "600"
              }}>AI 공부 계획 짜줘 ✨</button>

              <button onClick={() => { setTab("timer"); setSelectedSubject(null) }} style={{
                width: "100%", marginTop: "10px", padding: "14px",
                background: "#007aff", color: "#fff", borderRadius: "12px",
                fontSize: "15px", fontWeight: "600"
              }}>타이머 시작</button>
            </>
          )}
        </div>
      </>
    )
  }

  return (
    <>
      {planModal && <StudyPlanModal subject={planModal} onClose={() => { setPlanModal(null); fetchNotes() }} />}
      {noteModal && <NoteDetailModal note={noteModal} onClose={() => setNoteModal(null)} onDelete={deleteNote} />}
      {evalModal && (
        <SelfEvalModal
          subjectName={currentSubjectName}
          onClose={() => setEvalModal(false)}
          onSubmit={handleEvalSubmit}
        />
      )}

      <div style={{ padding: "60px 24px 24px" }}>
        <h1 style={{ fontSize: "28px", fontWeight: "700", marginBottom: "24px", letterSpacing: "-0.5px" }}>Study</h1>

        <div style={{ display: "flex", borderBottom: "1px solid #e5e5ea", marginBottom: "24px" }}>
          {["subjects", "notes", "timer"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: "8px 20px 10px", background: "none", fontSize: "14px",
              color: tab === t ? "#007aff" : "#8e8e93",
              fontWeight: tab === t ? "600" : "400",
              borderBottom: tab === t ? "2px solid #007aff" : "2px solid transparent",
              marginBottom: "-1px"
            }}>
              {t === "subjects" ? "과목" : t === "notes" ? "메모" : "타이머"}
            </button>
          ))}
        </div>

        {tab === "subjects" && (
          <>
            <button onClick={() => setShowAdd(!showAdd)} style={{
              background: "none", color: "#007aff", fontSize: "15px", fontWeight: "600", marginBottom: "20px"
            }}>{showAdd ? "취소" : "+ 과목 추가"}</button>

            {showAdd && (
              <div style={{ marginBottom: "24px" }}>
                {[
                  { key: "name", placeholder: "과목명", type: "text" },
                  { key: "exam_date", placeholder: "시험 날짜", type: "date" },
                  { key: "exam_range", placeholder: "시험 범위", type: "text" },
                  { key: "study_method", placeholder: "공부 방법", type: "text" },
                  { key: "materials", placeholder: "참고 자료", type: "text" },
                ].map(field => (
                  <input
                    key={field.key} type={field.type} placeholder={field.placeholder}
                    value={newSubject[field.key]}
                    onChange={e => setNewSubject({ ...newSubject, [field.key]: e.target.value })}
                    style={{
                      width: "100%", padding: "12px 0", fontSize: "15px", color: "#1c1c1e",
                      borderBottom: "1px solid #e5e5ea", background: "none", marginBottom: "4px"
                    }}
                  />
                ))}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px 0", borderBottom: "1px solid #e5e5ea", marginBottom: "16px" }}>
                  <span style={{ fontSize: "15px", color: "#8e8e93" }}>주간 목표</span>
                  <input
                    type="number" value={newSubject.weekly_goal_hours}
                    onChange={e => setNewSubject({ ...newSubject, weekly_goal_hours: e.target.value })}
                    style={{ width: "50px", fontSize: "15px", background: "none", color: "#1c1c1e", textAlign: "right" }}
                  />
                  <span style={{ fontSize: "15px", color: "#8e8e93" }}>시간</span>
                </div>
                <button onClick={addSubject} style={{
                  width: "100%", padding: "14px", background: "#007aff", color: "#fff",
                  borderRadius: "12px", fontSize: "15px", fontWeight: "600"
                }}>저장</button>
              </div>
            )}

            {subjects.length === 0
              ? <p style={{ fontSize: "15px", color: "#8e8e93" }}>과목을 추가해보세요</p>
              : subjects.map(s => (
                <div key={s.id} style={{
                  display: "flex", alignItems: "center",
                  paddingBottom: "16px", marginBottom: "16px", borderBottom: "1px solid #f2f2f7"
                }}>
                  <div onClick={() => openSubject(s)} style={{ flex: 1, cursor: "pointer" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "16px", fontWeight: "500", color: "#1c1c1e" }}>{s.name}</span>
                      {getDday(s.exam_date) && (
                        <span style={{
                          fontSize: "13px", fontWeight: "600",
                          color: parseInt((getDday(s.exam_date) || "").replace("D-", "")) <= 7 ? "#ff3b30" : "#007aff"
                        }}>{getDday(s.exam_date)}</span>
                      )}
                    </div>
                    {s.exam_range && <p style={{ fontSize: "13px", color: "#8e8e93", marginTop: "4px" }}>{s.exam_range}</p>}
                  </div>
                  <button onClick={() => setPlanModal(s)} style={{
                    marginLeft: "12px", padding: "6px 10px", background: "#f2f2f7",
                    borderRadius: "8px", fontSize: "12px", color: "#007aff", fontWeight: "600", flexShrink: 0
                  }}>계획 ✨</button>
                </div>
              ))
            }
          </>
        )}

        {tab === "notes" && (
          <>
            {notes.length === 0 ? (
              <p style={{ fontSize: "15px", color: "#8e8e93" }}>저장된 공부 계획 메모가 없어요. AI로 계획을 짜고 저장해봐!</p>
            ) : (
              notes.map(note => {
                const subject = subjects.find(s => s.id === note.subject_id)
                return (
                  <div key={note.id} onClick={() => setNoteModal(note)} style={{
                    padding: "14px 16px", background: "#fff", borderRadius: "12px",
                    marginBottom: "10px", cursor: "pointer", border: "0.5px solid #e5e5ea"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <p style={{ fontSize: "14px", fontWeight: "600", color: "#1c1c1e", flex: 1 }}>{note.title}</p>
                      {subject && (
                        <span style={{
                          fontSize: "11px", color: "#007aff", fontWeight: "600",
                          background: "#e8f0fe", borderRadius: "6px", padding: "2px 7px",
                          marginLeft: "8px", flexShrink: 0
                        }}>{subject.name}</span>
                      )}
                    </div>
                    <p style={{ fontSize: "12px", color: "#8e8e93", marginTop: "6px" }}>{note.content.slice(0, 60)}...</p>
                    <p style={{ fontSize: "11px", color: "#aeaeb2", marginTop: "6px" }}>
                      {new Date(note.created_at).toLocaleDateString("ko-KR")}
                    </p>
                  </div>
                )
              })
            )}
          </>
        )}

        {tab === "timer" && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "24px" }}>
              집중 타이머
            </p>
            <p style={{
              fontSize: "72px", fontWeight: "200", color: "#1c1c1e",
              letterSpacing: "-2px", marginBottom: "40px", fontVariantNumeric: "tabular-nums"
            }}>
              {formatTime(timer)}
            </p>
            <div style={{ display: "flex", gap: "16px", justifyContent: "center", marginBottom: "32px" }}>
              <button onClick={() => { setTimerRunning(false); setTimer(25 * 60) }} style={{
                background: "#f2f2f7", color: "#1c1c1e", borderRadius: "20px", padding: "10px 24px", fontSize: "15px"
              }}>초기화</button>
              <button onClick={timerRunning ? () => setTimerRunning(false) : startTimer} style={{
                background: "#007aff", color: "#fff", borderRadius: "20px",
                padding: "10px 32px", fontSize: "15px", fontWeight: "600"
              }}>
                {timerRunning ? "일시정지" : "시작"}
              </button>
            </div>
            <select
              value={timerSubject}
              onChange={e => setTimerSubject(e.target.value)}
              style={{
                padding: "10px 16px", fontSize: "15px",
                background: "#f2f2f7", borderRadius: "10px", color: "#1c1c1e", width: "100%"
              }}
            >
              <option value="">과목 선택</option>
              {subjects.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            {/* 에빙하우스 안내 */}
            <div style={{
              marginTop: "28px", padding: "14px 16px",
              background: "#f0f4ff", borderRadius: "12px", textAlign: "left"
            }}>
              <p style={{ fontSize: "12px", fontWeight: "600", color: "#007aff", marginBottom: "6px" }}>💡 에빙하우스 복습 시스템</p>
              <p style={{ fontSize: "12px", color: "#6e6e73", lineHeight: "1.6" }}>
                타이머 완료 후 이해도를 평가하면, 점수에 따라 1일·3일·7일 후 복습 할 일이 자동으로 추가돼!
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  )
}