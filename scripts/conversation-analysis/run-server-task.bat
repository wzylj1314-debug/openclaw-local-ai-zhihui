@echo off
cd /d "F:\AI???????\openclaw-local\scripts\conversation-analysis"
"F:\AI???????\openclaw-local\scripts\conversation-analysis\venv\Scripts\python.exe" -m uvicorn app:app --app-dir "F:\AI???????\openclaw-local\scripts\conversation-analysis\web" --host 127.0.0.1 --port 8910 >> "F:\AI???????\openclaw-local\scripts\conversation-analysis\server-task.log" 2>> "F:\AI???????\openclaw-local\scripts\conversation-analysis\server-task.err.log"
