@echo off
setlocal
set "NODE18=%LOCALAPPDATA%\Programs\node-v18.20.8\node-v18.20.8-win-x64\node.exe"
if not exist "%NODE18%" (
  echo Node.js 18.20.8 nao foi encontrado em "%NODE18%".
  pause
  exit /b 1
)
for /f %%R in ('powershell -NoProfile -Command "if (Test-NetConnection -ComputerName 127.0.0.1 -Port 3000 -InformationLevel Quiet) { 'BUSY' }"') do set "PORT_STATUS=%%R"
if "%PORT_STATUS%"=="BUSY" (
  echo O servidor ja esta ativo na porta 3000. Abra http://localhost:3000 no navegador.
  pause
  exit /b 0
)
echo Iniciando Mercado Agora com Node.js 18.20.8...
"%NODE18%" "%~dp0server.js"
pause
