import { useState, useEffect } from "react"
import axios from "axios"

const API = "http://localhost:8000"

export default function Todos() {
  const [todos, setTodos] = useState([])
  const [habits, setHabits] = useState([])
  const [habitLogs, setHabitLogs] = useState([])
  const [newTodo, setNewTodo] = useState("")
  const [newHabit, setNewHabit] = useState("")
  const [priority, setPriority] = useState("normal")
  const [dueDate, setDueDate] = useState("")
  const [tab, setTab] = useState("todo")
  const today = new Date().toISOString().split("T")[0]

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    const [t, h, hl] = await Promise.all([
      axios.get(`${API}/todos`),
      axios.get(`${API}/habits`),
      axios.get(`${API}/habit-logs?date=${today}`),
    ])
    setTodos(t.data)
    setHabits(h.data)
    setHabitLogs(hl.data)
  }

  const addTodo = async () => {
    if (!newTodo.trim()) return
    await axios.post(`${API}/todos`, {
      title: newTodo, priority, due_date: dueDate || today
    })
    setNewTodo("")
    fetchAll()
  }

  const toggleTodo = async (todo) => {
    await axios.patch(`${API}/todos/${todo.id}`, { is_done: todo.is_done ? 0 : 1 })
    fetchAll()
  }

  const deleteTodo = async (id) => {
    await axios.delete(`${API}/todos/${id}`)
    fetchAll()
  }

  const addHabit = async () => {
    if (!newHabit.trim()) return
    await axios.post(`${API}/habits`, { title: newHabit })
    setNewHabit("")
    fetchAll()
  }

  const toggleHabit = async (habit) => {
    const log = habitLogs.find(l => l.habit_id === habit.id)
    if (log) {
      await axios.patch(`${API}/habit-logs/${log.id}`, { is_done: log.is_done ? 0 : 1 })
    } else {
      await axios.post(`${API}/habit-logs`, { habit_id: habit.id, date: today, is_done: 1 })
    }
    fetchAll()
  }

  const isHabitDone = (habitId) => {
    const log = habitLogs.find(l => l.habit_id === habitId)
    return log?.is_done === 1
  }

  const todayTodos = todos.filter(t => t.due_date === today)
  const otherTodos = todos.filter(t => t.due_date !== today)

  return (
    <div style={{ padding: "60px 24px 24px", maxWidth: "600px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "28px", fontWeight: "700", marginBottom: "24px", letterSpacing: "-0.5px" }}>
        {tab === "todo" ? "Tasks" : "Habits"}
      </h1>

      <div style={{
        display: "flex",
        borderBottom: "1px solid #e5e5ea",
        marginBottom: "24px"
      }}>
        {["todo", "habit"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: "8px 20px 10px",
            background: "none",
            fontSize: "14px",
            color: tab === t ? "#007aff" : "#8e8e93",
            fontWeight: tab === t ? "600" : "400",
            borderBottom: tab === t ? "2px solid #007aff" : "2px solid transparent",
            marginBottom: "-1px"
          }}>
            {t === "todo" ? "할 일" : "습관"}
          </button>
        ))}
      </div>

      {tab === "todo" ? (
        <>
          <div style={{ marginBottom: "28px" }}>
            <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
              <input
                value={newTodo}
                onChange={e => setNewTodo(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addTodo()}
                placeholder="새 할 일"
                style={{
                  flex: 1, padding: "12px 0",
                  fontSize: "15px", color: "#1c1c1e",
                  borderBottom: "1px solid #e5e5ea",
                  background: "none"
                }}
              />
              <button onClick={addTodo} style={{
                color: "#007aff", fontSize: "15px",
                fontWeight: "600", background: "none",
                paddingBottom: "2px"
              }}>추가</button>
            </div>
            <div style={{ display: "flex", gap: "12px" }}>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value)}
                style={{
                  fontSize: "13px", color: "#8e8e93",
                  background: "none", padding: "4px 0"
                }}
              >
                <option value="normal">보통</option>
                <option value="high">긴급</option>
                <option value="low">낮음</option>
              </select>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                style={{
                  fontSize: "13px", color: "#8e8e93",
                  background: "none", padding: "4px 0"
                }}
              />
            </div>
          </div>

          <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "12px" }}>오늘</p>
          {todayTodos.length === 0
            ? <p style={{ fontSize: "15px", color: "#8e8e93", marginBottom: "24px" }}>없음</p>
            : todayTodos.map(todo => (
              <div key={todo.id} style={{
                display: "flex", alignItems: "center", gap: "12px",
                paddingBottom: "14px", marginBottom: "14px",
                borderBottom: "1px solid #f2f2f7"
              }}>
                <button onClick={() => toggleTodo(todo)} style={{
                  width: "22px", height: "22px", borderRadius: "50%", flexShrink: 0,
                  border: `1.5px solid ${todo.is_done ? "#007aff" : "#c7c7cc"}`,
                  background: todo.is_done ? "#007aff" : "none",
                  color: "#fff", fontSize: "11px"
                }}>
                  {todo.is_done ? "✓" : ""}
                </button>
                <span style={{
                  flex: 1, fontSize: "15px",
                  color: todo.is_done ? "#8e8e93" : "#1c1c1e",
                  textDecoration: todo.is_done ? "line-through" : "none"
                }}>{todo.title}</span>
                {todo.priority === "high" && (
                  <span style={{ fontSize: "12px", color: "#ff3b30", fontWeight: "600" }}>긴급</span>
                )}
                <button onClick={() => deleteTodo(todo.id)} style={{
                  color: "#c7c7cc", fontSize: "18px", background: "none", lineHeight: 1
                }}>×</button>
              </div>
            ))
          }

          {otherTodos.length > 0 && (
            <>
              <p style={{ fontSize: "11px", fontWeight: "600", color: "#8e8e93", letterSpacing: "0.8px", textTransform: "uppercase", margin: "24px 0 12px" }}>예정</p>
              {otherTodos.map(todo => (
                <div key={todo.id} style={{
                  display: "flex", alignItems: "center", gap: "12px",
                  paddingBottom: "14px", marginBottom: "14px",
                  borderBottom: "1px solid #f2f2f7"
                }}>
                  <button onClick={() => toggleTodo(todo)} style={{
                    width: "22px", height: "22px", borderRadius: "50%", flexShrink: 0,
                    border: `1.5px solid ${todo.is_done ? "#007aff" : "#c7c7cc"}`,
                    background: todo.is_done ? "#007aff" : "none",
                    color: "#fff", fontSize: "11px"
                  }}>
                    {todo.is_done ? "✓" : ""}
                  </button>
                  <span style={{ flex: 1, fontSize: "15px", color: "#1c1c1e" }}>{todo.title}</span>
                  <span style={{ fontSize: "12px", color: "#8e8e93" }}>{todo.due_date}</span>
                  <button onClick={() => deleteTodo(todo.id)} style={{
                    color: "#c7c7cc", fontSize: "18px", background: "none", lineHeight: 1
                  }}>×</button>
                </div>
              ))}
            </>
          )}
        </>
      ) : (
        <>
          <div style={{ display: "flex", gap: "8px", marginBottom: "28px" }}>
            <input
              value={newHabit}
              onChange={e => setNewHabit(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addHabit()}
              placeholder="새 습관"
              style={{
                flex: 1, padding: "12px 0",
                fontSize: "15px", color: "#1c1c1e",
                borderBottom: "1px solid #e5e5ea",
                background: "none"
              }}
            />
            <button onClick={addHabit} style={{
              color: "#007aff", fontSize: "15px",
              fontWeight: "600", background: "none"
            }}>추가</button>
          </div>

          {habits.length === 0
            ? <p style={{ fontSize: "15px", color: "#8e8e93" }}>습관을 추가해보세요</p>
            : habits.map(habit => (
              <div key={habit.id} style={{
                display: "flex", alignItems: "center", gap: "12px",
                paddingBottom: "14px", marginBottom: "14px",
                borderBottom: "1px solid #f2f2f7"
              }}>
                <button onClick={() => toggleHabit(habit)} style={{
                  width: "22px", height: "22px", borderRadius: "50%", flexShrink: 0,
                  border: `1.5px solid ${isHabitDone(habit.id) ? "#007aff" : "#c7c7cc"}`,
                  background: isHabitDone(habit.id) ? "#007aff" : "none",
                  color: "#fff", fontSize: "11px"
                }}>
                  {isHabitDone(habit.id) ? "✓" : ""}
                </button>
                <span style={{
                  fontSize: "15px",
                  color: isHabitDone(habit.id) ? "#8e8e93" : "#1c1c1e",
                  textDecoration: isHabitDone(habit.id) ? "line-through" : "none"
                }}>{habit.title}</span>
              </div>
            ))
          }
        </>
      )}
    </div>
  )
}