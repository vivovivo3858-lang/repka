@echo off
echo Установка ngrok...
npm install -g ngrok

echo.
echo Запуск ngrok на порту 3000...
ngrok http 3000

pause
