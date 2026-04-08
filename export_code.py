import os

TARGET_FILES = [
    "backend/main.py",
    "frontend/vite.config.js",
    "frontend/src/main.jsx",
    "frontend/src/App.jsx",
    "frontend/src/index.css",
    "frontend/src/components/RightPanel.jsx",
    "frontend/src/pages/Home.jsx",
    "frontend/src/pages/Todos.jsx",
    "frontend/src/pages/Study.jsx",
    "frontend/src/pages/Calendar.jsx",
    "frontend/src/pages/Chat.jsx",
]

output_lines = []

for rel_path in TARGET_FILES:
    if os.path.exists(rel_path):
        output_lines.append("=" * 60)
        output_lines.append(f"FILE: {rel_path}")
        output_lines.append("=" * 60)
        with open(rel_path, "r", encoding="utf-8") as f:
            output_lines.append(f.read())
        output_lines.append("")
    else:
        output_lines.append(f"[파일 없음: {rel_path}]")
        output_lines.append("")

result = "\n".join(output_lines)

with open("my_assistant_code.txt", "w", encoding="utf-8") as f:
    f.write(result)

print(f"✅ 완료! my_assistant_code.txt 저장됨 ({len(result):,} 글자)")