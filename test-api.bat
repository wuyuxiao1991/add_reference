@echo off

echo Testing backend API...
echo.

curl -X POST http://localhost:3001/api/references -H "Content-Type: application/json" -d "{\"content\": \"深度学习在自然语言处理中的应用\"}"

echo.
echo Test completed.
pause
