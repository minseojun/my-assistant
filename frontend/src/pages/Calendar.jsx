import { useState, useEffect } from "react"
import axios from "axios"

const API = "http://localhost:8000"

export default function Calendar() {
  const [todos, setTodos] = useState([])
  const [subjects, setSubjects] = useState([])
  const [gcalEvents, setGcalEvents] = useState([])
  const [gcalConnected, setGcalConnected] = useState(false)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0])
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [pushCount, setPushCount] = useState(0) // 이번에 추가된 개수 표시용
  const today = new Date().toISOString().split("T")[0]

  useEffect(() => {
    fetchAll()
    checkGcalStatus()
  }, [])

  useEffect(() => {
    if (gcalConnected) fetchGcalEvents()
  }, [gcalConnected, currentMonth])

  const fetchAll = async () => {
    const [t, s] = await Promise.all([
      axios.get(`${API}/todos`),
      axios.get(`${API}/subjects`),
    ])
    setTodos(t.data)
    setSubjects(s.data)
  }

  const checkGcalStatus = async () => {
    try {
      const res = await axios.get(`${API}/auth/status`)
      setGcalConnected(res.data.connected)
    } catch (e) {}
  }

  const fetchGcalEvents = async () => {
    try {
      const monthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`
      const res = await axios.get(`${API}/gcal/events?month=${monthStr}`)
      if (res.data.connected) {
        const events = res.data.events || []
        setGcalEvents(events)
        setGcalConnected(true)
        // 이벤트 불러온 후 자동으로 할 일에 푸시
        await pushEventsToTodos(events)
      }
    } catch (e) {}
  }

  const pushEventsToTodos = async (events) => {
    // 현재 todos 다시 가져오기 (중복 방지용)
    const todosRes = await axios.get(`${API}/todos`)
    const existingTitles = new Set(todosRes.data.map(t => t.title))

    let count = 0
    for (const event of events) {
      // 이미 같은 제목의 할 일이 있으면 스킵
      if (existingTitles.has(event.title)) continue
      // 과거 이벤트는 스킵 (오늘 이후만)
      if (event.date < today) continue

      await axios.post(`${API}/todos`, {
        title: event.title,
        due_date: event.date,
        priority: "normal",
      })
      existingTitles.add(event.title) // 같은 배치 내 중복 방지
      count++
    }

    if (count > 0) {
      setPushCount(count)
      setTimeout(() => setPushCount(0), 3000) // 3초 후 알림 사라짐
      fetchAll() // todos 새로고침
    }
  }

  const connectGcal = async () => {
    try {
      const res = await axios.get(`${API}/auth/google`)
      window.location.href = res.data.auth_url
    } catch (e) {
      alert("서버 연결을 확인해주세요.")
    }
  }

  const disconnectGcal = async () => {
    await axios.delete(`${API}/auth/google`)
    setGcalConnected(false)
    setGcalEvents([])
  }

  const getDaysInMonth = (date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    return {
      firstDay: new Date(year, month, 1).getDay(),
      daysInMonth: new Date(year, month + 1, 0).getDate(),
      year, month
    }
  }

  const { firstDay, daysInMonth, year, month } = getDaysInMonth(currentMonth)

  const getDateStr = (day) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`

  const hasTodo = (day) => todos.some(t => t.due_date === getDateStr(day) && !t.is_done)
  const hasExam = (day) => subjects.some(s => s.exam_date === getDateStr(day))
  const hasGcalEvent = (day) => gcalEvents.some(e => e.date === getDateStr(day))

  const selectedGcalEvents = gcalEvents.filter(e => e.date === selectedDate)
  const selectedTodos = todos.filter(t => t.due_date === selectedDate)
  const selectedExams = subjects.filter(s => s.exam_date === selectedDate)

  return (
    <div style={{ padding: "60px 24px 24px", maxWidth: "600px", margin: "0 auto" }}>

      {/* 헤더 */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <h1 style={{ fontSize: "28px", fontWeight: "700", letterSpacing: "-0.5px" }}>Calendar</h1>

        {gcalConnected ? (
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#34c759" }} />
            <span style={{ fontSize: "12px", color: "#34c759", fontWeight: "600" }}>구글 연동됨</span>
            <button onClick={disconnectGcal} style={{
              fontSize: "11px", color: "#8e8e93", background: "none",
              padding: "2px 8px", border: "1px solid #e5e5ea", borderRadius: "6px"
            }}>해제</button>
          </div>
        ) : (
          <button onClick={connectGcal} style={{
            display: "flex", alignItems: "center", gap: "6px",
            padding: "7px 14px", borderRadius: "8px",
            background: "#f2f2f7", fontSize: "13px", color: "#1c1c1e", fontWeight: "500"
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            구글 캘린더 연동
          </button>
        )}
      </div>

      {/* 푸시 완료 알림 */}
      {pushCount > 0 && (
        <div style={{
          background: "#f0fff4", border: "1px solid #34c759",
          borderRadius: "10px", padding: "10px 16px",
          marginBottom: "16px", fontSize: "13px", color: "#1c7a3a"
        }}>
          ✅ 구글 캘린더 이벤트 {pushCount}개를 할 일에 추가했어요!
        </div>
      )}

      {/* 월 네비게이션 */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <button onClick={() => setCurrentMonth(new Date(year, month - 1))} style={{
          background: "none", color: "#007aff", fontSize: "20px", padding: "4px 8px"
        }}>‹</button>
        <span style={{ fontSize: "15px", fontWeight: "600", color: "#1c1c1e" }}>
          {year}년 {month + 1}월
        </span>
        <button onClick={() => setCurrentMonth(new Date(year, month + 1))} style={{
          background: "none", color: "#007aff", fontSize: "20px", padding: "4px 8px"
        }}>›</button>
      </div>

      {/* 요일 헤더 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: "4px" }}>
        {["일", "월", "화", "수", "목", "금", "토"].map((d, i) => (
          <div key={d} style={{
            textAlign: "center", fontSize: "12px", fontWeight: "500",
            color: i === 0 ? "#ff3b30" : i === 6 ? "#007aff" : "#8e8e93", padding: "4px 0"
          }}>{d}</div>
        ))}
      </div>

      {/* 날짜 그리드 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: "28px" }}>
        {Array(firstDay).fill(null).map((_, i) => <div key={`e-${i}`} />)}
        {Array(daysInMonth).fill(null).map((_, i) => {
          const day = i + 1
          const dateStr = getDateStr(day)
          const isToday = dateStr === today
          const isSelected = dateStr === selectedDate
          return (
            <div key={day} onClick={() => setSelectedDate(dateStr)} style={{
              textAlign: "center", padding: "4px 0", cursor: "pointer"
            }}>
              <div style={{
                width: "32px", height: "32px", borderRadius: "50%", margin: "0 auto",
                background: isSelected ? "#007aff" : "none",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "14px",
                color: isSelected ? "#fff" : isToday ? "#007aff" : "#1c1c1e",
                fontWeight: isToday ? "700" : "400"
              }}>{day}</div>
              <div style={{ display: "flex", justifyContent: "center", gap: "2px", marginTop: "2px" }}>
                {hasTodo(day) && <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: isSelected ? "#fff" : "#007aff" }} />}
                {hasExam(day) && <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: isSelected ? "#fff" : "#ff3b30" }} />}
                {hasGcalEvent(day) && <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: isSelected ? "#fff" : "#34c759" }} />}
              </div>
            </div>
          )
        })}
      </div>

      {/* 선택 날짜 일정 */}
      <div style={{ borderTop: "1px solid #f2f2f7", paddingTop: "20px" }}>
        <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "16px" }}>
          {selectedDate}
        </p>

        {/* 시험 */}
        {selectedExams.map(s => (
          <div key={s.id} style={{ paddingBottom: "14px", marginBottom: "14px", borderBottom: "1px solid #f2f2f7" }}>
            <p style={{ fontSize: "15px", fontWeight: "500", color: "#ff3b30" }}>{s.name} 시험</p>
            {s.exam_range && <p style={{ fontSize: "13px", color: "#8e8e93", marginTop: "2px" }}>{s.exam_range}</p>}
          </div>
        ))}

        {/* 구글 캘린더 이벤트 */}
        {selectedGcalEvents.map(event => (
          <div key={event.id} style={{
            display: "flex", alignItems: "center", gap: "12px",
            paddingBottom: "14px", marginBottom: "14px", borderBottom: "1px solid #f2f2f7"
          }}>
            <div style={{ width: "6px", height: "6px", borderRadius: "50%", flexShrink: 0, background: "#34c759" }} />
            <span style={{ fontSize: "15px", color: "#1c1c1e", flex: 1 }}>{event.title}</span>
            <span style={{ fontSize: "11px", color: "#34c759", fontWeight: "600" }}>Google</span>
          </div>
        ))}

        {/* 할 일 */}
        {selectedTodos.length === 0 && selectedExams.length === 0 && selectedGcalEvents.length === 0 ? (
          <p style={{ fontSize: "15px", color: "#8e8e93" }}>일정 없음</p>
        ) : selectedTodos.map(todo => (
          <div key={todo.id} style={{
            display: "flex", alignItems: "center", gap: "12px",
            paddingBottom: "14px", marginBottom: "14px", borderBottom: "1px solid #f2f2f7"
          }}>
            <div style={{
              width: "6px", height: "6px", borderRadius: "50%", flexShrink: 0,
              background: todo.is_done ? "#c7c7cc" : todo.priority === "high" ? "#ff3b30" : "#007aff"
            }} />
            <span style={{
              fontSize: "15px", flex: 1,
              color: todo.is_done ? "#8e8e93" : "#1c1c1e",
              textDecoration: todo.is_done ? "line-through" : "none"
            }}>{todo.title}</span>
          </div>
        ))}
      </div>

      {/* 범례 */}
      <div style={{ display: "flex", gap: "16px", marginTop: "16px" }}>
        {[["#007aff", "할 일"], ["#ff3b30", "시험"], ["#34c759", "구글 캘린더"]].map(([color, label]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: color }} />
            <span style={{ fontSize: "11px", color: "#8e8e93" }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}