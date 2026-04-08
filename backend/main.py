from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, HTMLResponse
from dotenv import load_dotenv
import anthropic
import os
import json
from datetime import date, datetime, timedelta
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from contextlib import asynccontextmanager
import asyncio
import uuid
import requests as http_requests
from collections import defaultdict

load_dotenv()

DATABASE_URL = "sqlite:///./assistant.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine)

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
GOOGLE_REDIRECT_URI = "http://127.0.0.1:8000/auth/callback"
SCOPES = "https://www.googleapis.com/auth/calendar"
TOKEN_FILE = "google_token.json"

def init_db():
    with engine.connect() as conn:
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS todos (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            title TEXT NOT NULL,
            is_done INTEGER DEFAULT 0,
            priority TEXT DEFAULT 'normal',
            due_date TEXT,
            carried_over INTEGER DEFAULT 0,
            carry_count INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now'))
        )"""))
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS subjects (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            name TEXT NOT NULL,
            exam_date TEXT,
            exam_range TEXT,
            study_method TEXT,
            materials TEXT,
            weekly_goal_hours REAL DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now'))
        )"""))
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS habits (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            title TEXT NOT NULL,
            is_active INTEGER DEFAULT 1,
            created_at TEXT DEFAULT (datetime('now'))
        )"""))
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS habit_logs (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            habit_id TEXT REFERENCES habits(id),
            date TEXT DEFAULT (date('now')),
            is_done INTEGER DEFAULT 0
        )"""))
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS study_logs (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            subject_id TEXT REFERENCES subjects(id),
            date TEXT DEFAULT (date('now')),
            content TEXT,
            hours REAL,
            memo TEXT
        )"""))
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS focus_logs (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            subject_id TEXT REFERENCES subjects(id),
            started_at TEXT,
            duration_minutes INTEGER,
            date TEXT DEFAULT (date('now'))
        )"""))
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS chat_history (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )"""))
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS study_notes (
            id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
            subject_id TEXT REFERENCES subjects(id),
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )"""))
        conn.commit()

# ───── 자동 이월 ─────

def run_carryover():
    today = str(date.today())
    db = SessionLocal()
    try:
        overdue = db.execute(text("""
            SELECT * FROM todos WHERE is_done=0 AND due_date < :today AND due_date IS NOT NULL
        """), {"today": today}).fetchall()
        for row in overdue:
            db.execute(text("""
                UPDATE todos SET due_date=:today, carried_over=1, carry_count=carry_count+1 WHERE id=:id
            """), {"today": today, "id": dict(row._mapping)["id"]})
        db.commit()
        print(f"[이월] {len(overdue)}개 → {today}")
    finally:
        db.close()

async def carryover_scheduler():
    while True:
        now = datetime.now()
        next_midnight = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        await asyncio.sleep((next_midnight - now).total_seconds())
        run_carryover()

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    run_carryover()
    asyncio.create_task(carryover_scheduler())
    yield

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")

def new_id():
    return str(uuid.uuid4())

# ───── 구글 토큰 헬퍼 ─────

def save_token(token_data: dict):
    with open(TOKEN_FILE, "w") as f:
        json.dump(token_data, f)

def load_token() -> dict | None:
    if not os.path.exists(TOKEN_FILE):
        return None
    with open(TOKEN_FILE, "r") as f:
        return json.load(f)

def refresh_token(token_data: dict) -> dict | None:
    res = http_requests.post("https://oauth2.googleapis.com/token", data={
        "client_id": GOOGLE_CLIENT_ID,
        "client_secret": GOOGLE_CLIENT_SECRET,
        "refresh_token": token_data.get("refresh_token"),
        "grant_type": "refresh_token",
    })
    if res.status_code == 200:
        new_data = res.json()
        token_data["access_token"] = new_data["access_token"]
        token_data["expires_in"] = new_data.get("expires_in", 3600)
        token_data["issued_at"] = datetime.now().isoformat()
        save_token(token_data)
        return token_data
    return None

def get_valid_token() -> dict | None:
    token = load_token()
    if not token:
        return None
    issued_at = token.get("issued_at")
    expires_in = token.get("expires_in", 3600)
    if issued_at:
        elapsed = (datetime.now() - datetime.fromisoformat(issued_at)).total_seconds()
        if elapsed > expires_in - 60:
            token = refresh_token(token)
    return token

def gcal_request(method: str, url: str, **kwargs):
    token = get_valid_token()
    if not token:
        return None
    headers = {"Authorization": f"Bearer {token['access_token']}"}
    return http_requests.request(method, url, headers=headers, **kwargs)

# ───── 구글 OAuth 엔드포인트 ─────

@app.get("/auth/google")
def auth_google():
    auth_url = (
        "https://accounts.google.com/o/oauth2/v2/auth"
        f"?client_id={GOOGLE_CLIENT_ID}"
        f"&redirect_uri={GOOGLE_REDIRECT_URI}"
        f"&response_type=code"
        f"&scope={SCOPES}"
        f"&access_type=offline"
        f"&prompt=consent"
    )
    return {"auth_url": auth_url}

@app.get("/auth/callback")
def auth_callback(code: str, request: Request):
    res = http_requests.post("https://oauth2.googleapis.com/token", data={
        "code": code,
        "client_id": GOOGLE_CLIENT_ID,
        "client_secret": GOOGLE_CLIENT_SECRET,
        "redirect_uri": GOOGLE_REDIRECT_URI,
        "grant_type": "authorization_code",
    })
    if res.status_code != 200:
        return HTMLResponse(f"<h3>토큰 교환 실패: {res.text}</h3>")
    token_data = res.json()
    token_data["issued_at"] = datetime.now().isoformat()
    save_token(token_data)
    return RedirectResponse(url="http://localhost:5173/")

@app.get("/auth/status")
def auth_status():
    token = load_token()
    return {"connected": token is not None}

@app.delete("/auth/google")
def auth_disconnect():
    if os.path.exists(TOKEN_FILE):
        os.remove(TOKEN_FILE)
    return {"disconnected": True}

# ───── 구글 캘린더 API ─────

@app.get("/gcal/events")
def get_gcal_events(month: str = None):
    token = get_valid_token()
    if not token:
        return {"events": [], "connected": False}
    if month:
        year, m = map(int, month.split("-"))
    else:
        now = datetime.now()
        year, m = now.year, now.month
    time_min = datetime(year, m, 1).isoformat() + "Z"
    time_max = datetime(year + 1, 1, 1).isoformat() + "Z" if m == 12 else datetime(year, m + 1, 1).isoformat() + "Z"
    res = gcal_request("GET", "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        params={"timeMin": time_min, "timeMax": time_max, "singleEvents": "true", "orderBy": "startTime"})
    if not res or res.status_code != 200:
        return {"events": [], "connected": True}
    events = []
    for e in res.json().get("items", []):
        start = e["start"].get("date") or e["start"].get("dateTime", "")[:10]
        events.append({"id": e["id"], "title": e.get("summary", "(제목 없음)"), "date": start, "source": "google"})
    return {"events": events, "connected": True}

@app.post("/gcal/events")
def create_gcal_event(body: dict):
    token = get_valid_token()
    if not token:
        return {"error": "구글 캘린더 미연동"}
    event = {"summary": body.get("title"), "start": {"date": body.get("date")}, "end": {"date": body.get("date")}}
    if body.get("description"):
        event["description"] = body.get("description")
    res = gcal_request("POST", "https://www.googleapis.com/calendar/v3/calendars/primary/events", json=event)
    if res and res.status_code == 200:
        data = res.json()
        return {"id": data["id"], "title": data.get("summary")}
    return {"error": "이벤트 생성 실패"}

@app.delete("/gcal/events/{event_id}")
def delete_gcal_event(event_id: str):
    gcal_request("DELETE", f"https://www.googleapis.com/calendar/v3/calendars/primary/events/{event_id}")
    return {"deleted": event_id}

# ───── 할 일 API ─────

@app.get("/todos")
def get_todos():
    db = SessionLocal()
    result = db.execute(text("SELECT * FROM todos ORDER BY created_at DESC")).fetchall()
    db.close()
    return [dict(r._mapping) for r in result]

@app.post("/todos")
def create_todo(todo: dict):
    db = SessionLocal()
    id = new_id()
    db.execute(text("""
        INSERT INTO todos (id, title, priority, due_date)
        VALUES (:id, :title, :priority, :due_date)
    """), {"id": id, "title": todo.get("title"), "priority": todo.get("priority", "normal"), "due_date": todo.get("due_date")})
    db.commit()
    result = db.execute(text("SELECT * FROM todos WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

@app.patch("/todos/{id}")
def update_todo(id: str, data: dict):
    db = SessionLocal()
    fields = ", ".join([f"{k}=:{k}" for k in data.keys()])
    data["id"] = id
    db.execute(text(f"UPDATE todos SET {fields} WHERE id=:id"), data)
    db.commit()
    result = db.execute(text("SELECT * FROM todos WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

@app.delete("/todos/{id}")
def delete_todo(id: str):
    db = SessionLocal()
    db.execute(text("DELETE FROM todos WHERE id=:id"), {"id": id})
    db.commit()
    db.close()
    return {"deleted": id}

# ───── 습관 API ─────

@app.get("/habits")
def get_habits():
    db = SessionLocal()
    result = db.execute(text("SELECT * FROM habits WHERE is_active=1")).fetchall()
    db.close()
    return [dict(r._mapping) for r in result]

@app.post("/habits")
def create_habit(habit: dict):
    db = SessionLocal()
    id = new_id()
    db.execute(text("INSERT INTO habits (id, title) VALUES (:id, :title)"), {"id": id, "title": habit.get("title")})
    db.commit()
    result = db.execute(text("SELECT * FROM habits WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

@app.get("/habit-logs")
def get_habit_logs(date: str = None):
    db = SessionLocal()
    if date:
        result = db.execute(text("SELECT * FROM habit_logs WHERE date=:date"), {"date": date}).fetchall()
    else:
        result = db.execute(text("SELECT * FROM habit_logs")).fetchall()
    db.close()
    return [dict(r._mapping) for r in result]

@app.post("/habit-logs")
def create_habit_log(log: dict):
    db = SessionLocal()
    id = new_id()
    db.execute(text("""
        INSERT INTO habit_logs (id, habit_id, date, is_done)
        VALUES (:id, :habit_id, :date, :is_done)
    """), {"id": id, "habit_id": log.get("habit_id"), "date": log.get("date"), "is_done": log.get("is_done", True)})
    db.commit()
    result = db.execute(text("SELECT * FROM habit_logs WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

@app.patch("/habit-logs/{id}")
def update_habit_log(id: str, data: dict):
    db = SessionLocal()
    fields = ", ".join([f"{k}=:{k}" for k in data.keys()])
    data["id"] = id
    db.execute(text(f"UPDATE habit_logs SET {fields} WHERE id=:id"), data)
    db.commit()
    result = db.execute(text("SELECT * FROM habit_logs WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

# ───── 공부 API ─────

@app.get("/subjects")
def get_subjects():
    db = SessionLocal()
    result = db.execute(text("SELECT * FROM subjects ORDER BY exam_date ASC")).fetchall()
    db.close()
    return [dict(r._mapping) for r in result]

@app.post("/subjects")
def create_subject(subject: dict):
    db = SessionLocal()
    id = new_id()
    db.execute(text("""
        INSERT INTO subjects (id, name, exam_date, exam_range, study_method, materials, weekly_goal_hours)
        VALUES (:id, :name, :exam_date, :exam_range, :study_method, :materials, :weekly_goal_hours)
    """), {
        "id": id, "name": subject.get("name"), "exam_date": subject.get("exam_date"),
        "exam_range": subject.get("exam_range"), "study_method": subject.get("study_method"),
        "materials": subject.get("materials"), "weekly_goal_hours": subject.get("weekly_goal_hours", 0)
    })
    db.commit()
    result = db.execute(text("SELECT * FROM subjects WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

@app.patch("/subjects/{id}")
def update_subject(id: str, data: dict):
    db = SessionLocal()
    fields = ", ".join([f"{k}=:{k}" for k in data.keys()])
    data["id"] = id
    db.execute(text(f"UPDATE subjects SET {fields} WHERE id=:id"), data)
    db.commit()
    result = db.execute(text("SELECT * FROM subjects WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

@app.delete("/subjects/{id}")
def delete_subject(id: str):
    db = SessionLocal()
    db.execute(text("DELETE FROM subjects WHERE id=:id"), {"id": id})
    db.commit()
    db.close()
    return {"deleted": id}

# ───── 집중 로그 API ─────

@app.get("/focus-logs")
def get_focus_logs():
    db = SessionLocal()
    result = db.execute(text("SELECT * FROM focus_logs ORDER BY date DESC")).fetchall()
    db.close()
    return [dict(r._mapping) for r in result]

@app.post("/focus-logs")
def create_focus_log(log: dict):
    db = SessionLocal()
    id = new_id()
    db.execute(text("""
        INSERT INTO focus_logs (id, subject_id, started_at, duration_minutes, date)
        VALUES (:id, :subject_id, :started_at, :duration_minutes, :date)
    """), {
        "id": id, "subject_id": log.get("subject_id"), "started_at": log.get("started_at"),
        "duration_minutes": log.get("duration_minutes"), "date": log.get("date")
    })
    db.commit()
    db.close()
    return {"id": id}

# ───── 공부 메모 API ─────

@app.get("/study-notes")
def get_study_notes(subject_id: str = None):
    db = SessionLocal()
    if subject_id:
        result = db.execute(text("SELECT * FROM study_notes WHERE subject_id=:sid ORDER BY created_at DESC"), {"sid": subject_id}).fetchall()
    else:
        result = db.execute(text("SELECT * FROM study_notes ORDER BY created_at DESC")).fetchall()
    db.close()
    return [dict(r._mapping) for r in result]

@app.post("/study-notes")
def create_study_note(note: dict):
    db = SessionLocal()
    id = new_id()
    db.execute(text("""
        INSERT INTO study_notes (id, subject_id, title, content)
        VALUES (:id, :subject_id, :title, :content)
    """), {"id": id, "subject_id": note.get("subject_id"), "title": note.get("title"), "content": note.get("content")})
    db.commit()
    result = db.execute(text("SELECT * FROM study_notes WHERE id=:id"), {"id": id}).fetchone()
    db.close()
    return dict(result._mapping)

@app.delete("/study-notes/{id}")
def delete_study_note(id: str):
    db = SessionLocal()
    db.execute(text("DELETE FROM study_notes WHERE id=:id"), {"id": id})
    db.commit()
    db.close()
    return {"deleted": id}

# ───── AI 챗봇 API ─────

@app.post("/chat")
def chat(body: dict):
    user_message = body.get("message")
    today = str(date.today())
    db = SessionLocal()
    todos = [dict(r._mapping) for r in db.execute(text("SELECT * FROM todos WHERE due_date=:today AND is_done=0"), {"today": today}).fetchall()]
    subjects = [dict(r._mapping) for r in db.execute(text("SELECT * FROM subjects")).fetchall()]
    habits = [dict(r._mapping) for r in db.execute(text("SELECT * FROM habits WHERE is_active=1")).fetchall()]
    focus_logs = [dict(r._mapping) for r in db.execute(text("SELECT * FROM focus_logs WHERE date=:today"), {"today": today}).fetchall()]
    db.close()
    context = f"""
오늘 날짜: {today}
📌 오늘 미완료 할 일: {json.dumps(todos, ensure_ascii=False)}
📚 등록된 과목: {json.dumps(subjects, ensure_ascii=False)}
📈 습관 목록: {json.dumps(habits, ensure_ascii=False)}
⏱️ 오늘 집중 기록: {json.dumps(focus_logs, ensure_ascii=False)}
"""
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1000,
        system=f"너는 사용자의 개인 비서야. 친근하고 간결하게 한국어로 답해줘. 마크다운 문법(**, __, ##, -, * 등)을 절대 사용하지 마. 순수한 텍스트로만 답해줘.\n{context}",
        messages=[{"role": "user", "content": user_message}]
    )
    reply = response.content[0].text
    db = SessionLocal()
    db.execute(text("INSERT INTO chat_history (id, role, content) VALUES (:id, :role, :content)"),
               {"id": new_id(), "role": "user", "content": user_message})
    db.execute(text("INSERT INTO chat_history (id, role, content) VALUES (:id, :role, :content)"),
               {"id": new_id(), "role": "assistant", "content": reply})
    db.commit()
    db.close()
    return {"reply": reply}

# ───── 브리핑 API ─────

briefing_cache = {}

@app.get("/briefing")
def get_briefing():
    today = str(date.today())
    if today in briefing_cache:
        return {"briefing": briefing_cache[today]}
    db = SessionLocal()
    todos = [dict(r._mapping) for r in db.execute(text("SELECT * FROM todos WHERE due_date=:today AND is_done=0"), {"today": today}).fetchall()]
    subjects = [dict(r._mapping) for r in db.execute(text("SELECT * FROM subjects")).fetchall()]
    db.close()
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=500,
        messages=[{"role": "user", "content": f"오늘 날짜: {today}\n할 일: {json.dumps(todos, ensure_ascii=False)}\n과목: {json.dumps(subjects, ensure_ascii=False)}\n3~4줄 브리핑 + 응원 한마디. 마크다운 문법(**, __, ##, -, * 등)을 절대 사용하지 마. 순수한 텍스트로만 작성해줘."}]
    )
    briefing_cache[today] = response.content[0].text
    return {"briefing": briefing_cache[today]}

# ───── 패턴 피드백 API ─────

pattern_cache = {}

@app.get("/pattern-feedback")
def get_pattern_feedback():
    today = str(date.today())
    if today in pattern_cache:
        return {"feedback": pattern_cache[today]}
    db = SessionLocal()
    week_ago = str(date.today() - timedelta(days=7))
    todos_recent = [dict(r._mapping) for r in db.execute(text("SELECT * FROM todos WHERE due_date >= :w AND due_date < :t"), {"w": week_ago, "t": today}).fetchall()]
    total_todos = len(todos_recent)
    done_todos = len([t for t in todos_recent if t["is_done"]])
    carried_todos = len([t for t in todos_recent if t.get("carry_count", 0) > 1])
    todo_rate = round(done_todos / total_todos * 100) if total_todos > 0 else 0
    habits = [dict(r._mapping) for r in db.execute(text("SELECT * FROM habits WHERE is_active=1")).fetchall()]
    habit_logs = [dict(r._mapping) for r in db.execute(text("SELECT * FROM habit_logs WHERE date >= :w AND date < :t"), {"w": week_ago, "t": today}).fetchall()]
    total_slots = len(habits) * 7
    done_habits = len([l for l in habit_logs if l["is_done"]])
    habit_rate = round(done_habits / total_slots * 100) if total_slots > 0 else 0
    focus = [dict(r._mapping) for r in db.execute(text("SELECT * FROM focus_logs WHERE date >= :w AND date < :t"), {"w": week_ago, "t": today}).fetchall()]
    focus_hours = round(sum(f.get("duration_minutes", 0) or 0 for f in focus) / 60, 1)
    db.close()
    if total_todos == 0 and total_slots == 0:
        return {"feedback": None}
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=300,
        messages=[{"role": "user", "content": f"최근 7일: 할일완료율 {todo_rate}% ({done_todos}/{total_todos}), 이월 {carried_todos}개, 습관완료율 {habit_rate}%, 공부 {focus_hours}시간.\n잘한 점 1가지, 개선할 점 1가지를 각각 한 줄씩 이모지 붙여서 친근하게."}]
    )
    pattern_cache[today] = response.content[0].text
    return {"feedback": pattern_cache[today]}

# ───── 스마트 공부 계획 API ─────

def analyze_study_pattern(db, subject_id: str) -> dict:
    today = date.today()
    month_ago = str(today - timedelta(days=30))
    focus_logs = [dict(r._mapping) for r in db.execute(text(
        "SELECT * FROM focus_logs WHERE date >= :m ORDER BY date"
    ), {"m": month_ago}).fetchall()]
    weekday_minutes = defaultdict(list)
    for log in focus_logs:
        try:
            d = datetime.strptime(log["date"], "%Y-%m-%d")
            weekday_minutes[d.weekday()].append(log.get("duration_minutes") or 0)
        except:
            pass
    weekday_names = ["월", "화", "수", "목", "금", "토", "일"]
    avg_by_day = {}
    for wd, mins in weekday_minutes.items():
        avg_by_day[wd] = round(sum(mins) / len(mins)) if mins else 0
    best_days = []
    if avg_by_day:
        max_avg = max(avg_by_day.values())
        best_days = [weekday_names[wd] for wd, avg in avg_by_day.items() if avg >= max_avg * 0.7]
    all_focus = [dict(r._mapping) for r in db.execute(text("SELECT * FROM focus_logs")).fetchall()]
    total_mins = sum(f.get("duration_minutes") or 0 for f in all_focus)
    unique_days = len(set(f["date"] for f in all_focus)) or 1
    daily_avg_hours = round(total_mins / unique_days / 60, 1)
    carried = db.execute(text("SELECT COUNT(*) as cnt FROM todos WHERE carry_count > 1")).fetchone()
    carried_count = carried[0] if carried else 0
    week_ago = str(today - timedelta(days=7))
    habit_logs = [dict(r._mapping) for r in db.execute(text("SELECT * FROM habit_logs WHERE date >= :w"), {"w": week_ago}).fetchall()]
    habits = [dict(r._mapping) for r in db.execute(text("SELECT * FROM habits WHERE is_active=1")).fetchall()]
    total_slots = len(habits) * 7
    done_habits = len([l for l in habit_logs if l["is_done"]])
    habit_rate = round(done_habits / total_slots * 100) if total_slots > 0 else 0
    return {
        "daily_avg_hours": daily_avg_hours,
        "best_days": best_days if best_days else ["평일"],
        "carried_count": carried_count,
        "habit_rate": habit_rate,
        "avg_by_day": avg_by_day,
        "weekday_names": weekday_names,
    }

@app.post("/study-plan")
def generate_study_plan(body: dict):
    subject_id = body.get("subject_id")
    db = SessionLocal()
    row = db.execute(text("SELECT * FROM subjects WHERE id=:id"), {"id": subject_id}).fetchone()
    if not row:
        db.close()
        return {"error": "과목을 찾을 수 없어요."}
    subject = dict(row._mapping)
    pattern = analyze_study_pattern(db, subject_id)
    db.close()
    today = date.today()
    today_str = str(today)
    days_left = None
    if subject.get("exam_date"):
        try:
            exam_dt = datetime.strptime(subject["exam_date"], "%Y-%m-%d").date()
            days_left = (exam_dt - today).days
        except:
            pass
    available_hours = round(days_left * pattern["daily_avg_hours"], 1) if days_left and days_left > 0 else None
    smart_context = f"""
[사용자 공부 패턴 분석]
- 하루 평균 공부 시간: {pattern['daily_avg_hours']}시간
- 공부 잘 되는 요일: {', '.join(pattern['best_days'])}
- 최근 미룬 할 일 수: {pattern['carried_count']}개
- 최근 습관 완료율: {pattern['habit_rate']}%
- 시험까지 남은 일수: {days_left if days_left else '미정'}일
- 현실적인 총 공부 가능 시간: {available_hours if available_hours else '계산 불가'}시간
"""
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=2000,
        messages=[{"role": "user", "content": f"""과목: {subject.get('name')}
시험 날짜: {subject.get('exam_date') or '미정'}
시험 범위: {subject.get('exam_range') or '미정'}
공부 방법: {subject.get('study_method') or '미정'}
참고 자료: {subject.get('materials') or '없음'}
주간 목표 시간: {subject.get('weekly_goal_hours') or 0}시간
오늘 날짜: {today_str}
{smart_context}
위 패턴 분석을 반드시 반영해서 현실적인 주차별 공부 계획을 짜줘.
공부 잘 되는 요일에 어려운 내용 배치하고, 시험 3일 전은 복습만 하도록 계획해줘.
마크다운 문법(**, ##, -, * 등)은 절대 사용하지 마. 순수 텍스트로만. 친근한 말투로."""}]
    )
    return {"plan": response.content[0].text}

# ───── 오늘 공부 제안 API ─────

suggestion_cache = {}

@app.get("/study-suggestion")
def get_study_suggestion():
    today = str(date.today())
    if today in suggestion_cache:
        return suggestion_cache[today]

    db = SessionLocal()
    subjects = [dict(r._mapping) for r in db.execute(text("SELECT * FROM subjects ORDER BY exam_date ASC")).fetchall()]
    today_focus = [dict(r._mapping) for r in db.execute(text("SELECT * FROM focus_logs WHERE date=:today"), {"today": today}).fetchall()]
    today_todos = [dict(r._mapping) for r in db.execute(text("SELECT * FROM todos WHERE due_date=:today AND is_done=0"), {"today": today}).fetchall()]

    # 오늘 이미 공부한 과목
    studied_subject_ids = set(f["subject_id"] for f in today_focus if f["subject_id"])
    today_focus_minutes = sum(f.get("duration_minutes", 0) or 0 for f in today_focus)

    # 시험 D-day 기준 우선순위 계산
    urgent_subjects = []
    for s in subjects:
        if not s.get("exam_date"):
            continue
        try:
            diff = (datetime.strptime(s["exam_date"], "%Y-%m-%d").date() - date.today()).days
            if 0 <= diff <= 14:
                urgent_subjects.append({"name": s["name"], "dday": diff, "id": s["id"]})
        except:
            pass
    urgent_subjects.sort(key=lambda x: x["dday"])

    # 복습 할 일 (에빙하우스)
    review_todos = [t for t in today_todos if t["title"].startswith("[복습]")]

    db.close()

    if not subjects:
        return {"suggestion": None, "reason": None}

    # AI 없이 순수 로직으로 제안 생성 (토큰 0)
    suggestion = None
    reason = None

    if review_todos:
        suggestion = review_todos[0]["title"].replace("[복습] ", "")
        reason = "에빙하우스 복습 일정이에요! 잊기 전에 복습하면 기억에 오래 남아요."
    elif urgent_subjects:
        top = urgent_subjects[0]
        if top["dday"] == 0:
            suggestion = f"{top['name']} 시험 당일! 마지막 복습"
            reason = "오늘이 시험날이에요. 핵심만 빠르게 훑어봐요!"
        elif top["dday"] <= 3:
            suggestion = f"{top['name']} 집중 복습"
            reason = f"시험까지 {top['dday']}일 남았어요. 지금이 가장 중요한 시간이에요!"
        else:
            suggestion = f"{top['name']} 공부"
            reason = f"시험까지 {top['dday']}일 남았어요. 오늘 조금씩 준비해봐요."
    elif subjects:
        # 오늘 안 한 과목 우선
        not_studied = [s for s in subjects if s["id"] not in studied_subject_ids]
        target = not_studied[0] if not_studied else subjects[0]
        suggestion = f"{target['name']} 공부"
        reason = "오늘 아직 안 한 과목이에요. 꾸준히 하는 게 중요해요!"

    if today_focus_minutes >= 120:
        reason = (reason or "") + f" (오늘 이미 {today_focus_minutes // 60}시간 {today_focus_minutes % 60}분 공부했어요! 잘하고 있어요 🎉)"

    result = {"suggestion": suggestion, "reason": reason}
    suggestion_cache[today] = result
    return result

# ───── 시간대 분석 API ─────

time_insight_cache = {}

@app.get("/time-insight")
def get_time_insight():
    today = str(date.today())
    if today in time_insight_cache:
        return time_insight_cache[today]

    db = SessionLocal()
    # 최근 30일 focus_logs의 started_at 시간대 분석
    month_ago = str(date.today() - timedelta(days=30))
    focus_logs = [dict(r._mapping) for r in db.execute(text(
        "SELECT * FROM focus_logs WHERE date >= :m AND started_at IS NOT NULL"
    ), {"m": month_ago}).fetchall()]
    db.close()

    if len(focus_logs) < 3:
        return {"insight": None}  # 데이터 부족

    # 시간대별 집중 빈도 집계
    hour_counts = defaultdict(int)
    hour_minutes = defaultdict(int)
    for log in focus_logs:
        try:
            dt = datetime.fromisoformat(log["started_at"])
            hour_counts[dt.hour] += 1
            hour_minutes[dt.hour] += log.get("duration_minutes") or 0
        except:
            pass

    if not hour_counts:
        return {"insight": None}

    # 가장 많이 공부한 시간대 TOP 3
    sorted_hours = sorted(hour_counts.items(), key=lambda x: x[1], reverse=True)
    top_hours = sorted_hours[:3]

    # 시간대를 텍스트로 변환
    def hour_label(h):
        if 5 <= h < 9: return "이른 아침"
        elif 9 <= h < 12: return "오전"
        elif 12 <= h < 14: return "점심"
        elif 14 <= h < 18: return "오후"
        elif 18 <= h < 22: return "저녁"
        else: return "밤"

    best_hour = top_hours[0][0]
    best_label = hour_label(best_hour)
    best_minutes = hour_minutes[best_hour]

    # 요일별 분석
    weekday_counts = defaultdict(int)
    for log in focus_logs:
        try:
            d = datetime.strptime(log["date"], "%Y-%m-%d")
            weekday_counts[d.weekday()] += 1
        except:
            pass
    weekday_names = ["월", "화", "수", "목", "금", "토", "일"]
    best_weekday = max(weekday_counts, key=weekday_counts.get) if weekday_counts else None
    best_weekday_name = weekday_names[best_weekday] if best_weekday is not None else None

    insight = {
        "best_hour": best_hour,
        "best_label": best_label,
        "best_minutes_avg": round(best_minutes / max(hour_counts[best_hour], 1)),
        "best_weekday": best_weekday_name,
        "total_sessions": len(focus_logs),
        "top_hours": [{"hour": h, "label": hour_label(h), "count": c} for h, c in top_hours],
    }

    time_insight_cache[today] = {"insight": insight}
    return {"insight": insight}

# ───── 수동 이월 (테스트용) ─────

@app.post("/carryover")
def manual_carryover():
    run_carryover()
    return {"status": "ok"}

@app.get("/")
def root():
    return {"status": "ok", "message": "비서 서버 실행 중 🚀"}