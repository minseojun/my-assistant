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
              padding: "10px 0", borderBottom: "1px solid #e5e5ea", background: "none"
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
              padding: "10px 0", borderBottom: "1px solid #e5e5ea", background: "none"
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

// ───── 메인 Chat ─────
export default function Chat() {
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

  const quickButtons = ["오늘 브리핑", "이번 주 회고", "공부 계획 짜줘", "미룬 일 알려줘"]

  return (
    <>
      {modal && (
        <AddTodoModal
          defaultTitle={modal.defaultTitle}
          onClose={() => setModal(null)}
          onAdd={() => setLastAdded(Date.now())}
        />
      )}

      <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        <div style={{ padding: "60px 24px 16px" }}>
          <h1 style={{ fontSize: "28px", fontWeight: "700", letterSpacing: "-0.5px" }}>AI 비서</h1>
        </div>

        <div style={{
          display: "flex", gap: "8px", padding: "0 24px 16px",
          overflowX: "auto", borderBottom: "1px solid #f2f2f7"
        }}>
          {quickButtons.map(btn => (
            <button key={btn} onClick={() => setInput(btn)} style={{
              background: "#f2f2f7", color: "#1c1c1e",
              borderRadius: "20px", padding: "6px 14px",
              fontSize: "13px", whiteSpace: "nowrap", fontWeight: "400"
            }}>{btn}</button>
          ))}
        </div>

        <div style={{
          flex: 1, overflowY: "auto",
          padding: "20px 24px",
          display: "flex", flexDirection: "column", gap: "16px"
        }}>
          {messages.map((msg, i) => (
            <div key={i}>
              <div style={{
                display: "flex",
                justifyContent: msg.role === "user" ? "flex-end" : "flex-start"
              }}>
                <div style={{
                  maxWidth: "78%",
                  background: msg.role === "user" ? "#007aff" : "#f2f2f7",
                  color: msg.role === "user" ? "#fff" : "#1c1c1e",
                  borderRadius: msg.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                  padding: "12px 16px", fontSize: "15px", lineHeight: "1.5"
                }}>
                  {msg.content}
                </div>
              </div>

              {/* AI 답변 아래 할 일 추가 버튼 */}
              {msg.role === "assistant" && i > 0 && (
                <div style={{ marginTop: "8px", paddingLeft: "2px" }}>
                  <button
                    onClick={() => setModal({ defaultTitle: "" })}
                    style={{
                      fontSize: "12px", color: "#007aff",
                      background: "none", padding: "3px 10px",
                      borderRadius: "8px", border: "1px solid #d1e8ff"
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
                background: "#f2f2f7", borderRadius: "18px 18px 18px 4px",
                padding: "12px 16px", color: "#8e8e93", fontSize: "15px"
              }}>···</div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div style={{
          padding: "12px 24px 80px", borderTop: "1px solid #f2f2f7",
          display: "flex", gap: "12px", alignItems: "center"
        }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="메시지 입력"
            style={{
              flex: 1, padding: "10px 16px",
              background: "#f2f2f7", borderRadius: "20px",
              fontSize: "15px", color: "#1c1c1e"
            }}
          />
          <button onClick={send} style={{
            background: "#007aff", color: "#fff",
            borderRadius: "50%", width: "36px", height: "36px",
            fontSize: "16px", flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>↑</button>
        </div>
      </div>
    </>
  )
}