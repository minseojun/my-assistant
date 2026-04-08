import { useState, useEffect, useRef, createContext, useContext } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Home from "./pages/Home"
import Todos from "./pages/Todos"
import Study from "./pages/Study"
import Calendar from "./pages/Calendar"
import RightPanel from "./components/RightPanel"
import axios from "axios"

const API = "http://localhost:8000"

export const TimerContext = createContext(null)
export function useTimer() { return useContext(TimerContext) }

const tabs = [
  { id: "home", label: "홈" },
  { id: "todos", label: "할 일" },
  { id: "study", label: "공부" },
  { id: "calendar", label: "캘린더" },
]

// ───── 마스코트 SVG 컴포넌트 ─────
function Mascot({ mood }) {
  // mood: "happy" | "worried" | "normal"
  // 요일별 캐릭터 (0=일, 1=월, ..., 6=토)
  const day = new Date().getDay()
  const characters = ["seal", "seal", "seal", "seal", "seal", "seal", "seal"]
  const character = characters[day]
  const size = 42

  // 공통 눈 표정
  const Eyes = ({ cx1, cy1, cx2, cy2, r = 4 }) => {
    if (mood === "happy") return (
      <>
        <path d={`M${cx1 - r} ${cy1} Q${cx1} ${cy1 - r * 1.4} ${cx1 + r} ${cy1}`} fill="none" stroke="#1a1008" strokeWidth="2" strokeLinecap="round"/>
        <path d={`M${cx2 - r} ${cy2} Q${cx2} ${cy2 - r * 1.4} ${cx2 + r} ${cy2}`} fill="none" stroke="#1a1008" strokeWidth="2" strokeLinecap="round"/>
      </>
    )
    if (mood === "worried") return (
      <>
        <circle cx={cx1} cy={cy1} r={r} fill="#1a1008"/>
        <circle cx={cx2} cy={cy2} r={r} fill="#1a1008"/>
        <circle cx={cx1 + 1.5} cy={cy1 - 1.5} r="1.2" fill="white"/>
        <circle cx={cx2 + 1.5} cy={cy2 - 1.5} r="1.2" fill="white"/>
        <path d={`M${cx1 - r} ${cy1 - r} Q${cx1} ${cy1 - r * 1.8} ${cx1 + r} ${cy1 - r}`} fill="none" stroke="#1a1008" strokeWidth="1.5" strokeLinecap="round"/>
        <path d={`M${cx2 - r} ${cy2 - r} Q${cx2} ${cy2 - r * 1.8} ${cx2 + r} ${cy2 - r}`} fill="none" stroke="#1a1008" strokeWidth="1.5" strokeLinecap="round"/>
      </>
    )
    return (
      <>
        <circle cx={cx1} cy={cy1} r={r} fill="#1a1008"/>
        <circle cx={cx2} cy={cy2} r={r} fill="#1a1008"/>
        <circle cx={cx1 + 1.5} cy={cy1 - 1.5} r="1.2" fill="white"/>
        <circle cx={cx2 + 1.5} cy={cy2 - 1.5} r="1.2" fill="white"/>
      </>
    )
  }

  const Mouth = ({ cx, cy, mood }) => {
    if (mood === "happy") return <path d={`M${cx - 5} ${cy} Q${cx} ${cy + 5} ${cx + 5} ${cy}`} fill="none" stroke="#8a4020" strokeWidth="1.5" strokeLinecap="round"/>
    if (mood === "worried") return <path d={`M${cx - 4} ${cy + 3} Q${cx} ${cy} ${cx + 4} ${cy + 3}`} fill="none" stroke="#8a4020" strokeWidth="1.5" strokeLinecap="round"/>
    return <path d={`M${cx - 4} ${cy} Q${cx} ${cy + 3} ${cx + 4} ${cy}`} fill="none" stroke="#8a4020" strokeWidth="1.5" strokeLinecap="round"/>
  }

  const Sparkle = () => mood === "happy" ? (
    <text x={size - 4} y="7" fontSize="8" textAnchor="middle">✦</text>
  ) : mood === "worried" ? (
    <ellipse cx={size - 2} cy="6" rx="1.8" ry="3" fill="#7ec8e3" opacity="0.85" transform={`rotate(-15,${size - 2},6)`}/>
  ) : null

  const svgProps = { width: size, height: size, viewBox: `0 0 ${size} ${size}`, style: { display: "block" } }

  if (character === "guineapig") return (
    <svg {...svgProps}>
      <ellipse cx="16" cy="22" rx="12" ry="8" fill="#c8956c"/>
      <ellipse cx="16" cy="13" rx="9" ry="8" fill="#c8956c"/>
      <ellipse cx="8" cy="7" rx="3.5" ry="4.5" fill="#c8956c"/>
      <ellipse cx="8" cy="7" rx="2" ry="3" fill="#f2b89a"/>
      <ellipse cx="24" cy="7" rx="3.5" ry="4.5" fill="#c8956c"/>
      <ellipse cx="24" cy="7" rx="2" ry="3" fill="#f2b89a"/>
      <Eyes cx1={12} cy1={12} cx2={20} cy2={12} r={2.5}/>
      <ellipse cx="16" cy="16" rx="2.5" ry="2" fill="#e8857a"/>
      <Mouth cx={16} cy={19} mood={mood}/>
      <ellipse cx="10" cy="14" rx="2.5" ry="1.5" fill="#f4a0a0" opacity="0.5"/>
      <ellipse cx="22" cy="14" rx="2.5" ry="1.5" fill="#f4a0a0" opacity="0.5"/>
      <Sparkle/>
    </svg>
  )

  if (character === "seal") return (
    <svg {...svgProps}>
      <ellipse cx="16" cy="22" rx="9" ry="10" fill="#5a7fa8"/>
      <ellipse cx="16" cy="11" rx="8" ry="7" fill="#5a7fa8"/>
      <Eyes cx1={12} cy1={10} cx2={20} cy2={10} r={2.5}/>
      <ellipse cx="16" cy="14" rx="2.5" ry="2" fill="#2c3e6e"/>
      <line x1="7" y1="14" x2="13" y2="15" stroke="#8ab4d4" strokeWidth="0.8"/>
      <line x1="7" y1="16" x2="13" y2="16" stroke="#8ab4d4" strokeWidth="0.8"/>
      <line x1="19" y1="15" x2="25" y2="14" stroke="#8ab4d4" strokeWidth="0.8"/>
      <line x1="19" y1="16" x2="25" y2="16" stroke="#8ab4d4" strokeWidth="0.8"/>
      <Mouth cx={16} cy={17} mood={mood}/>
      <ellipse cx="7" cy="22" rx="5" ry="2.5" fill="#4a6f98" transform="rotate(-25,7,22)"/>
      <ellipse cx="25" cy="22" rx="5" ry="2.5" fill="#4a6f98" transform="rotate(25,25,22)"/>
      <path d="M11 30 Q16 34 21 30" fill="#4a6f98"/>
      <ellipse cx="16" cy="23" rx="6" ry="7" fill="#8ab4d4" opacity="0.35"/>
      <Sparkle/>
    </svg>
  )

  if (character === "rabbit") return (
    <svg {...svgProps}>
      <ellipse cx="16" cy="22" rx="11" ry="8" fill="#f0d0d8"/>
      <ellipse cx="16" cy="14" rx="9" ry="8" fill="#f0d0d8"/>
      <ellipse cx="10" cy="5" rx="3.5" ry="7" fill="#f0d0d8"/>
      <ellipse cx="10" cy="5" rx="2" ry="5" fill="#f4a0b8"/>
      <ellipse cx="22" cy="5" rx="3.5" ry="7" fill="#f0d0d8"/>
      <ellipse cx="22" cy="5" rx="2" ry="5" fill="#f4a0b8"/>
      <Eyes cx1={12} cy1={13} cx2={20} cy2={13} r={2.5}/>
      <ellipse cx="16" cy="17" rx="2.5" ry="2" fill="#e8a0b0"/>
      <Mouth cx={16} cy={20} mood={mood}/>
      <ellipse cx="10" cy="15" rx="2.5" ry="1.5" fill="#f4a0a0" opacity="0.5"/>
      <ellipse cx="22" cy="15" rx="2.5" ry="1.5" fill="#f4a0a0" opacity="0.5"/>
      <circle cx="16" cy="30" r="2.5" fill="white"/>
      <Sparkle/>
    </svg>
  )

  if (character === "dog") return (
    <svg {...svgProps}>
      <ellipse cx="16" cy="22" rx="12" ry="8" fill="#d4a870"/>
      <ellipse cx="16" cy="13" rx="10" ry="9" fill="#d4a870"/>
      <ellipse cx="6" cy="16" rx="4.5" ry="7" fill="#b8894c" transform="rotate(-10,6,16)"/>
      <ellipse cx="26" cy="16" rx="4.5" ry="7" fill="#b8894c" transform="rotate(10,26,16)"/>
      <Eyes cx1={12} cy1={11} cx2={20} cy2={11} r={2.5}/>
      <ellipse cx="16" cy="16" rx="3.5" ry="3" fill="#c07840"/>
      <ellipse cx="16" cy="17" rx="2" ry="1.5" fill="#1a0800"/>
      <Mouth cx={16} cy={20} mood={mood}/>
      <ellipse cx="10" cy="13" rx="2.5" ry="1.5" fill="#f4a0a0" opacity="0.4"/>
      <ellipse cx="22" cy="13" rx="2.5" ry="1.5" fill="#f4a0a0" opacity="0.4"/>
      <path d="M27 22 Q33 17 30 11" fill="none" stroke="#d4a870" strokeWidth="3" strokeLinecap="round"/>
      <Sparkle/>
    </svg>
  )

  if (character === "cat") return (
    <svg {...svgProps}>
      <ellipse cx="16" cy="22" rx="11" ry="8" fill="#888"/>
      <ellipse cx="16" cy="13" rx="9.5" ry="8.5" fill="#888"/>
      <polygon points="8,8 4,0 12,6" fill="#888"/>
      <polygon points="8.5,7 5.5,1.5 11,5.5" fill="#d4a0b0"/>
      <polygon points="24,8 20,6 28,0" fill="#888"/>
      <polygon points="23.5,7 21,5.5 26.5,1.5" fill="#d4a0b0"/>
      <Eyes cx1={12} cy1={12} cx2={20} cy2={12} r={2.5}/>
      <polygon points="16,16 13,19 19,19" fill="#e8a0b0"/>
      <path d="M13 19 Q10 21 7 20" fill="none" stroke="#b06080" strokeWidth="1" strokeLinecap="round"/>
      <path d="M19 19 Q22 21 25 20" fill="none" stroke="#b06080" strokeWidth="1" strokeLinecap="round"/>
      <line x1="4" y1="15" x2="12" y2="16" stroke="#ccc" strokeWidth="0.7"/>
      <line x1="4" y1="17" x2="12" y2="17" stroke="#ccc" strokeWidth="0.7"/>
      <line x1="20" y1="16" x2="28" y2="15" stroke="#ccc" strokeWidth="0.7"/>
      <line x1="20" y1="17" x2="28" y2="17" stroke="#ccc" strokeWidth="0.7"/>
      <path d="M27 22 Q33 16 30 9" fill="none" stroke="#888" strokeWidth="3" strokeLinecap="round"/>
      <Sparkle/>
    </svg>
  )

  if (character === "possum") return (
    <svg {...svgProps}>
      <ellipse cx="16" cy="22" rx="11" ry="8" fill="#b8a8c8"/>
      <ellipse cx="16" cy="13" rx="9" ry="8.5" fill="#b8a8c8"/>
      <ellipse cx="8" cy="7" rx="4.5" ry="6" fill="#b8a8c8"/>
      <ellipse cx="8" cy="7" rx="3" ry="4.5" fill="#e8d8f0"/>
      <ellipse cx="24" cy="7" rx="4.5" ry="6" fill="#b8a8c8"/>
      <ellipse cx="24" cy="7" rx="3" ry="4.5" fill="#e8d8f0"/>
      <Eyes cx1={12} cy1={12} cx2={20} cy2={12} r={2.5}/>
      <ellipse cx="16" cy="16" rx="3" ry="2.5" fill="#e8b8c8"/>
      <ellipse cx="16" cy="17" rx="1.8" ry="1.2" fill="#1a0a18"/>
      <Mouth cx={16} cy={20} mood={mood}/>
      <line x1="4" y1="15" x2="13" y2="16" stroke="#d8c8e8" strokeWidth="0.7"/>
      <line x1="4" y1="17" x2="13" y2="17" stroke="#d8c8e8" strokeWidth="0.7"/>
      <line x1="4" y1="19" x2="13" y2="18" stroke="#d8c8e8" strokeWidth="0.7"/>
      <line x1="19" y1="16" x2="28" y2="15" stroke="#d8c8e8" strokeWidth="0.7"/>
      <line x1="19" y1="17" x2="28" y2="17" stroke="#d8c8e8" strokeWidth="0.7"/>
      <line x1="19" y1="18" x2="28" y2="19" stroke="#d8c8e8" strokeWidth="0.7"/>
      <path d="M16 30 Q24 33 26 28 Q28 23 24 21" fill="none" stroke="#a898b8" strokeWidth="2.5" strokeLinecap="round"/>
      <Sparkle/>
    </svg>
  )

  // 너구리 (일요일)
  return (
    <svg {...svgProps}>
      <ellipse cx="16" cy="22" rx="12" ry="8" fill="#a8a0a0"/>
      <ellipse cx="16" cy="13" rx="10" ry="9" fill="#a8a0a0"/>
      <ellipse cx="7" cy="6" rx="4" ry="5" fill="#a8a0a0"/>
      <ellipse cx="7" cy="6" rx="2.5" ry="3.5" fill="#d8d0d0"/>
      <ellipse cx="25" cy="6" rx="4" ry="5" fill="#a8a0a0"/>
      <ellipse cx="25" cy="6" rx="2.5" ry="3.5" fill="#d8d0d0"/>
      <ellipse cx="12" cy="13" rx="4.5" ry="4" fill="#3a3030"/>
      <ellipse cx="20" cy="13" rx="4.5" ry="4" fill="#3a3030"/>
      <Eyes cx1={12} cy1={12} cx2={20} cy2={12} r={2.5}/>
      <ellipse cx="16" cy="18" rx="5" ry="3.5" fill="#d8d0c8"/>
      <ellipse cx="16" cy="18" rx="2.5" ry="1.8" fill="#2a1810"/>
      <Mouth cx={16} cy={22} mood={mood}/>
      <line x1="5" y1="17" x2="13" y2="18" stroke="#d8d0d0" strokeWidth="0.8"/>
      <line x1="5" y1="19" x2="13" y2="19" stroke="#d8d0d0" strokeWidth="0.8"/>
      <line x1="19" y1="18" x2="27" y2="17" stroke="#d8d0d0" strokeWidth="0.8"/>
      <line x1="19" y1="19" x2="27" y2="19" stroke="#d8d0d0" strokeWidth="0.8"/>
      <path d="M27 22 Q33 16 30 9" fill="none" stroke="#a8a0a0" strokeWidth="3.5" strokeLinecap="round"/>
      <path d="M27 22 Q33 16 30 9" fill="none" stroke="#3a3030" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3,3"/>
      <Sparkle/>
    </svg>
  )
}

// ───── 메인 App ─────
export default function App() {
  const [activeTab, setActiveTab] = useState("home")
  const [mood, setMood] = useState("normal")

  const [timer, setTimer] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerSubject, setTimerSubject] = useState("")
  const [timerStarted, setTimerStarted] = useState(null)
  const intervalRef = useRef(null)

  // 오늘 할 일 완료율로 표정 결정
  useEffect(() => {
    const fetchMood = async () => {
      try {
        const today = new Date().toISOString().split("T")[0]
        const res = await axios.get(`${API}/todos`)
        const todayTodos = res.data.filter(t => t.due_date === today)
        if (todayTodos.length === 0) { setMood("normal"); return }
        const remaining = todayTodos.filter(t => !t.is_done).length
        const total = todayTodos.length
        if (remaining === 0) setMood("happy")
        else if (remaining / total >= 0.6) setMood("worried")
        else setMood("normal")
      } catch { setMood("normal") }
    }
    fetchMood()
    const interval = setInterval(fetchMood, 60000) // 1분마다 갱신
    return () => clearInterval(interval)
  }, [])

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

  const startTimer = (subjectId = "") => {
    setTimerSubject(subjectId)
    setTimerStarted(new Date().toISOString())
    setTimerRunning(true)
  }
  const stopTimer = () => setTimerRunning(false)
  const resetTimer = () => { setTimerRunning(false); setTimer(25 * 60) }
  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0")
    const s = String(sec % 60).padStart(2, "0")
    return `${m}:${s}`
  }

  const timerValue = {
    timer, setTimer, timerRunning, setTimerRunning,
    timerSubject, setTimerSubject, timerStarted, setTimerStarted,
    startTimer, stopTimer, resetTimer, formatTime,
  }

  const renderPage = () => {
    switch (activeTab) {
      case "home": return <Home onNavigate={setActiveTab} />
      case "todos": return <Todos />
      case "study": return <Study />
      case "calendar": return <Calendar />
      default: return <Home onNavigate={setActiveTab} />
    }
  }

  const dayNames = ["일", "월", "화", "수", "목", "금", "토"]
  const characterNames = ["너구리", "기니피그", "물개", "토끼", "강아지", "고양이", "주머니쥐"]
  const todayChar = characterNames[new Date().getDay()]

  return (
    <TimerContext.Provider value={timerValue}>
      <div style={{
        display: "flex", flexDirection: "column",
        height: "100vh", background: "var(--bg)", overflow: "hidden"
      }}>
        {/* 상단 탭바 */}
        <nav style={{
          display: "flex", alignItems: "center",
          padding: "0 24px",
          background: "rgba(255,255,255,0.85)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--border)",
          height: "56px", flexShrink: 0, zIndex: 100, gap: "4px"
        }}>
          {/* 마스코트 + 타이틀 */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginRight: "20px" }}>
            <div title={`오늘의 친구: ${todayChar}`} style={{ lineHeight: 0, cursor: "default" }}>
              <Mascot mood={mood} />
            </div>
            <span style={{
              fontSize: "22px", fontWeight: "700",
              color: "var(--text-primary)", letterSpacing: "-0.5px"
            }}>Minseo Jr.</span>
          </div>

          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                position: "relative", padding: "6px 16px", borderRadius: "8px",
                background: activeTab === tab.id ? "rgba(0,0,0,0.06)" : "none",
                color: activeTab === tab.id ? "var(--text-primary)" : "var(--text-secondary)",
                fontSize: "17px",
                fontWeight: activeTab === tab.id ? "600" : "400",
                transition: "all 0.15s ease"
              }}
            >
              {tab.label}
            </button>
          ))}

          {/* 타이머 실행 중 표시 */}
          {timerRunning && (
            <div style={{
              marginLeft: "auto", display: "flex", alignItems: "center", gap: "8px",
              background: "#007aff", borderRadius: "20px", padding: "5px 14px"
            }}>
              <div style={{
                width: "6px", height: "6px", borderRadius: "50%",
                background: "#fff", animation: "pulse 1s infinite"
              }} />
              <span style={{ fontSize: "14px", fontWeight: "600", color: "#fff", fontVariantNumeric: "tabular-nums" }}>
                {formatTime(timer)}
              </span>
              <button onClick={stopTimer} style={{
                fontSize: "12px", color: "rgba(255,255,255,0.8)", background: "none"
              }}>■</button>
            </div>
          )}
        </nav>

        {/* 메인 영역 */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <div style={{ flex: 1, overflowY: "auto", background: "var(--bg)" }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                style={{ minHeight: "100%" }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </div>
          <RightPanel />
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </TimerContext.Provider>
  )
}