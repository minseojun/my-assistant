import { useState, useRef, useEffect } from "react"
import axios from "axios"

const API = "http://localhost:8000"

// ───── 할 일 추가 팝업 ─────
function AddTodoModal({ defaultTitle, onClose, onAdd }) {
  const [title, setTitle] = useState(defaultTitle || "")
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0])
  const [priority, setPriority] = useState("normal")

  const handleAdd = async () => {
    if (!title.trim()) return
    await axios.post(`${API}/todos`, { title, due_date: dueDate, priority })
    onAdd()
    onClose()
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center"
    }} onClick={onClose}>
      <div style={{
        background: "#fff", borderRadius: "16px",
        padding: "24px", width: "320px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.15)"
      }} onClick={e => e.stopPropagation()}>
        <p style={{ fontSize: "16px", fontWeight: "700", marginBottom: "20px", color: "#1c1c1e" }}>
          할 일 추가
        </p>

        <div style={{ marginBottom: "16px" }}>
          <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.6px", textTransform: "uppercase", marginBottom: "8px" }}>제목</p>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAdd()}
            autoFocus
            style={{
              width: "100%", fontSize: "15px", color: "#1c1c1e",
              padding: "10px 0", borderBottom: "1px solid #e5e5ea",
              background: "none"
            }}
          />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.6px", textTransform: "uppercase", marginBottom: "8px" }}>날짜</p>
          <input
            type="date"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            style={{
              width: "100%", fontSize: "15px", color: "#1c1c1e",
              padding: "10px 0", borderBottom: "1px solid #e5e5ea",
              background: "none"
            }}
          />
        </div>

        <div style={{ marginBottom: "24px" }}>
          <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.6px", textTransform: "uppercase", marginBottom: "8px" }}>우선순위</p>
          <div style={{ display: "flex", gap: "8px" }}>
            {[["normal", "보통"], ["high", "긴급"], ["low", "낮음"]].map(([val, label]) => (
              <button key={val} onClick={() => setPriority(val)} style={{
                flex: 1, padding: "8px", borderRadius: "8px", fontSize: "13px",
                background: priority === val ? "#007aff" : "#f2f2f7",
                color: priority === val ? "#fff" : "#1c1c1e",
                fontWeight: priority === val ? "600" : "400"
              }}>{label}</button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={onClose} style={{
            flex: 1, padding: "12px", borderRadius: "10px",
            fontSize: "15px", background: "#f2f2f7", color: "#1c1c1e"
          }}>취소</button>
          <button onClick={handleAdd} style={{
            flex: 1, padding: "12px", borderRadius: "10px",
            fontSize: "15px", background: "#007aff", color: "#fff", fontWeight: "600"
          }}>추가</button>
        </div>
      </div>
    </div>
  )
}

// ───── 메인 RightPanel ─────
export default function RightPanel() {
  const [tab, setTab] = useState("timer")
  const [timer, setTimer] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerStarted, setTimerStarted] = useState(null)
  const intervalRef = useRef(null)

  const [messages, setMessages] = useState([
    { role: "assistant", content: "안녕하세요. 무엇이든 물어보세요." }
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(null)
  const [lastAdded, setLastAdded] = useState(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current)
            setTimerRunning(false)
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

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0")
    const s = String(sec % 60).padStart(2, "0")
    return `${m}:${s}`
  }

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput("")
    setMessages(prev => [...prev, { role: "user", content: userMsg }])
    setLoading(true)
    try {
      const res = await axios.post(`${API}/chat`, { message: userMsg })
      setMessages(prev => [...prev, { role: "assistant", content: res.data.reply }])
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "서버 연결을 확인해주세요." }])
    }
    setLoading(false)
  }

  const quickButtons = ["오늘 브리핑", "공부 계획", "미룬 일", "이번 주 회고"]
  const progress = ((25 * 60 - timer) / (25 * 60)) * 100

  return (
    <>
      {modal && (
        <AddTodoModal
          defaultTitle={modal.defaultTitle}
          onClose={() => setModal(null)}
          onAdd={() => setLastAdded(Date.now())}
        />
      )}

      <div style={{
        width: "390px", flexShrink: 0,
        background: "#ffffff",
        borderLeft: "1px solid #e5e5ea",
        display: "flex", flexDirection: "column",
        height: "100%"
      }}>
        {/* 탭 */}
        <div style={{ display: "flex", borderBottom: "1px solid #e5e5ea", padding: "0 20px" }}>
          {["timer", "chat"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: "14px 16px 12px", background: "none", fontSize: "13px",
              color: tab === t ? "#1c1c1e" : "#8e8e93",
              fontWeight: tab === t ? "600" : "400",
              borderBottom: tab === t ? "2px solid #1c1c1e" : "2px solid transparent",
              marginBottom: "-1px"
            }}>
              {t === "timer" ? "타이머" : "AI 비서"}
            </button>
          ))}
        </div>

        {tab === "timer" ? (
          <div style={{
            flex: 1, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", padding: "24px 28px"
          }}>
            <div style={{ position: "relative", marginBottom: "28px" }}>
              <svg width="160" height="160" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="80" cy="80" r="68" fill="none" stroke="#f2f2f7" strokeWidth="7" />
                <circle
                  cx="80" cy="80" r="68" fill="none"
                  stroke="#007aff" strokeWidth="7"
                  strokeDasharray={`${2 * Math.PI * 68}`}
                  strokeDashoffset={`${2 * Math.PI * 68 * (1 - progress / 100)}`}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 1s linear" }}
                />
              </svg>
              <div style={{
                position: "absolute", top: "50%", left: "50%",
                transform: "translate(-50%, -50%)", textAlign: "center"
              }}>
                <p style={{
                  fontSize: "32px", fontWeight: "300", color: "#1c1c1e",
                  letterSpacing: "-1px", fontVariantNumeric: "tabular-nums"
                }}>{formatTime(timer)}</p>
                <p style={{ fontSize: "12px", color: "#8e8e93" }}>뽀모도로</p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={() => { setTimerRunning(false); setTimer(25 * 60) }} style={{
                padding: "10px 20px", borderRadius: "20px",
                background: "#f2f2f7", color: "#1c1c1e", fontSize: "14px"
              }}>초기화</button>
              <button onClick={() => {
                if (!timerRunning) setTimerStarted(new Date().toISOString())
                setTimerRunning(!timerRunning)
              }} style={{
                padding: "10px 24px", borderRadius: "20px",
                background: "#007aff", color: "#fff", fontSize: "14px", fontWeight: "600"
              }}>
                {timerRunning ? "일시정지" : "시작"}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* 빠른 버튼 */}
            <div style={{
              display: "flex", flexWrap: "wrap", gap: "6px",
              padding: "14px 20px", borderBottom: "1px solid #f2f2f7"
            }}>
              {quickButtons.map(btn => (
                <button key={btn} onClick={() => setInput(btn)} style={{
                  background: "#f2f2f7", color: "#1c1c1e",
                  borderRadius: "12px", padding: "5px 12px", fontSize: "12px"
                }}>{btn}</button>
              ))}
            </div>

            {/* 메시지 목록 */}
            <div style={{
              flex: 1, overflowY: "auto", padding: "14px 20px",
              display: "flex", flexDirection: "column", gap: "10px"
            }}>
              {messages.map((msg, i) => (
                <div key={i}>
                  <div style={{
                    display: "flex",
                    justifyContent: msg.role === "user" ? "flex-end" : "flex-start"
                  }}>
                    <div style={{
                      maxWidth: "85%",
                      background: msg.role === "user" ? "#007aff" : "#f2f2f7",
                      color: msg.role === "user" ? "#fff" : "#1c1c1e",
                      borderRadius: msg.role === "user" ? "14px 14px 3px 14px" : "14px 14px 14px 3px",
                      padding: "10px 14px", fontSize: "14px", lineHeight: "1.5"
                    }}>
                      {msg.content}
                    </div>
                  </div>

                  {/* AI 답변 아래 할 일 추가 버튼 */}
                  {msg.role === "assistant" && i > 0 && (
                    <div style={{ marginTop: "6px", paddingLeft: "2px" }}>
                      <button
                        onClick={() => setModal({ defaultTitle: "" })}
                        style={{
                          fontSize: "11px", color: "#007aff",
                          background: "none", padding: "2px 6px",
                          borderRadius: "6px",
                          border: "1px solid #d1e8ff"
                        }}
                      >
                        + 할 일로 추가
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                  <div style={{
                    background: "#f2f2f7", borderRadius: "14px 14px 14px 3px",
                    padding: "10px 14px", color: "#8e8e93", fontSize: "14px"
                  }}>···</div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* 입력창 */}
            <div style={{
              padding: "12px 20px", borderTop: "1px solid #f2f2f7",
              display: "flex", gap: "8px", alignItems: "center"
            }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && send()}
                placeholder="메시지 입력"
                style={{
                  flex: 1, padding: "9px 14px",
                  background: "#f2f2f7", borderRadius: "18px",
                  fontSize: "14px", color: "#1c1c1e"
                }}
              />
              <button onClick={send} style={{
                background: "#007aff", color: "#fff",
                borderRadius: "50%", width: "34px", height: "34px",
                fontSize: "15px", flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center"
              }}>↑</button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}