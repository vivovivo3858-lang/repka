@echo off
chcp 65001 >nul
echo ========================================
echo Talky Voice Chat - Запуск с ngrok
echo ========================================
echo.

echo Шаг 1: Установка ngrok (если не установлен)...
npm list -g ngrok >nul 2>&1
if errorlevel 1 (
    echo Установка ngrok...
    npm install -g ngrok
) else (
    echo ngrok уже установлен
)

echo.
echo Шаг 2: Запуск сервера на порту 3000...
echo Откройте новое окно CMD и выполните: ngrok http 3000
echo.
echo Сервер запущен на: http://localhost:3000
echo.
echo Нажмите Ctrl+C чтобы остановить сервер
echo.

npm run dev

pause
