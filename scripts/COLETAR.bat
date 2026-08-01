@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
cd /d "%~dp0"

echo ==========================================================
echo   COLETOR DE ACERVO - PROJUDI / TJGO
echo ==========================================================
echo.

REM ---- localiza o interpretador --------------------------------------
set PY=
py --version >nul 2>&1 && set PY=py
if not defined PY (python --version >nul 2>&1 && set PY=python)
REM O PATH nem sempre atualiza logo apos a instalacao, entao procura
REM tambem nos diretorios onde o instalador costuma colocar o Python.
if not defined PY (
    for %%d in (
        "%LOCALAPPDATA%\Programs\Python\Python313\python.exe"
        "%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
        "%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
        "%ProgramFiles%\Python313\python.exe"
        "%ProgramFiles%\Python312\python.exe"
        "%ProgramFiles%\Python311\python.exe"
        "C:\Python313\python.exe"
        "C:\Python312\python.exe"
    ) do (
        if not defined PY (
            if exist %%d set PY=%%d
        )
    )
)
if not defined PY (
    echo Python nao encontrado.
    echo Abra primeiro o arquivo 0-INSTALAR.bat
    echo.
    echo Se preferir instalar na mao:
    echo     winget install -e --id Python.Python.3.12
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('"%PY%" --version 2^>^&1') do echo Interpretador: %%v

REM ---- dependencias -------------------------------------------------
"%PY%" -c "import playwright, openpyxl" >nul 2>&1
if errorlevel 1 (
    echo Instalando playwright e openpyxl ^(so na primeira vez^)...
    "%PY%" -m pip install --quiet --upgrade pip
    "%PY%" -m pip install --quiet playwright openpyxl
    "%PY%" -c "import playwright, openpyxl" >nul 2>&1
    if errorlevel 1 (
        echo.
        echo Falhou a instalacao das dependencias. Rode na mao:
        echo     "%PY%" -m pip install playwright openpyxl
        pause
        exit /b 1
    )
    echo Dependencias instaladas.
)

REM ---- tipo de ato --------------------------------------------------
REM Se veio pronto de um atalho (COLETAR_PC1_*.bat), nao pergunta nada.
if defined TIPO_ATO goto :tipo_definido

echo Qual tipo de ato vai coletar?
echo    1 - Sentenca
echo    2 - Decisao
echo    3 - Despacho
set /p OPC="Numero [1]: "
if "%OPC%"=="2" set TIPO_ATO=Decisao
if "%OPC%"=="3" set TIPO_ATO=Despacho
if not defined TIPO_ATO set TIPO_ATO=Sentenca

:tipo_definido
if not defined DELAY set DELAY=2
if not defined DATA_INI set DATA_INI=01/01/2025
if not defined DATA_FIM set DATA_FIM=31/07/2026
echo    tipo  : %TIPO_ATO%
echo    datas : %DATA_INI% a %DATA_FIM%
echo    pausa : %DELAY%s entre paginas
echo.

REM ---- Chrome com depuracao remota -----------------------------------
REM Perfil dedicado, separado do Chrome do dia a dia.
REM
REM Este e o ponto que fazia tudo falhar: apontando --user-data-dir para o
REM perfil normal, se ja houver um Chrome vivo (inclusive processo em segundo
REM plano, invisivel), a janela nova apenas se anexa a ele e a porta de
REM depuracao nunca abre. Com diretorio proprio, o Chrome e obrigado a subir um
REM processo novo, e a porta abre sempre -- sem precisar fechar nada.
REM
REM O perfil comeca vazio. Nao precisa de login: a consulta e publica.
set PERFIL=%LOCALAPPDATA%\ActusRect\ChromeColeta
if not exist "%PERFIL%" mkdir "%PERFIL%" >nul 2>&1

set CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist %CHROME% set CHROME="C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
if not exist %CHROME% (
    echo Nao achei o chrome.exe. Edite este .bat e ajuste o caminho.
    pause
    exit /b 1
)

echo Abrindo uma janela do Chrome com perfil dedicado...
echo ^(seu Chrome normal pode continuar aberto^)
start "" %CHROME% --remote-debugging-port=9222 ^
    --user-data-dir="%PERFIL%" ^
    --no-first-run --no-default-browser-check ^
    "https://projudi.tjgo.jus.br/ConsultaPublicacao"

echo.
echo Aguardando a porta de depuracao 9222 abrir...
set PORTA_OK=
for /l %%i in (1,1,25) do (
    if not defined PORTA_OK (
        curl -s -o nul http://127.0.0.1:9222/json/version >nul 2>&1 && set PORTA_OK=1
        if not defined PORTA_OK timeout /t 1 /nobreak >nul
    )
)

if not defined PORTA_OK (
    echo.
    echo ==========================================================
    echo   A PORTA 9222 NAO ABRIU
    echo ==========================================================
    echo Quase sempre e um Chrome que ficou rodando em segundo plano:
    echo a janela nova se anexa a ele e a porta nao chega a abrir.
    echo.
    echo   1. feche TODAS as janelas do Chrome
    echo   2. abra o Gerenciador de Tarefas ^(Ctrl+Shift+Esc^)
    echo   3. encerre qualquer "Google Chrome" que ainda apareca
    echo   4. rode este arquivo de novo
    echo.
    echo Para conferir manualmente, abra no navegador:
    echo   http://127.0.0.1:9222/json/version
    echo.
    pause
    exit /b 1
)
echo Porta 9222 respondendo. Chrome pronto.

echo.
echo ==========================================================
echo   AGORA, NO CHROME:
echo ==========================================================
echo   1. marque "Pesquisa por Campo Especifico"
echo   2. Magistrado     : DANILO LUIZ MEIRELES DOS SANTOS
echo   3. Tipo de Arquivo: %TIPO_ATO%
echo   4. Data Inicial   : %DATA_INI%
echo      Data Final     : %DATA_FIM%
echo   5. resolva o Cloudflare, se aparecer
echo   6. clique em Consultar e espere os resultados
echo ==========================================================
echo.
pause

"%PY%" coletar_acervo_projudi.py

echo.
echo Progresso salvo. Rodar de novo continua de onde parou.
pause
