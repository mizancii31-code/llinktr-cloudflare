@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title llinktr.com - Cloudflare Workers + D1 Canli Yayin

set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"

echo ========================================================
echo   llinktr.com - Cloudflare Workers & D1 Yayin Sihirbazi
echo ========================================================
echo.

if not exist "node_modules" (
  echo [1/6] Paketler yukleniyor (npm install)...
  call npm install
)

echo [2/6] Cloudflare hesabi kontrol ediliyor...
call npx wrangler whoami
if errorlevel 1 (
  echo Tarayici uzerinden Cloudflare girisi aciliyor...
  call npx wrangler login
)

echo.
echo [3/6] D1 veritabani (llinktr-db) kontrolu...
echo Eger henuz olusturmadiysaniz simdi olusturup database_id'yi wrangler.toml'a yazin.
set /p CREATE_DB="Yeni 'llinktr-db' D1 veritabani olusturulsun mu? (E/H) [H]: "
if /I "!CREATE_DB!"=="E" (
  call npx wrangler d1 create llinktr-db
  echo.
  echo Yukaridaki 'database_id' degerini wrangler.toml dosyasina yapistirip kaydedin.
  pause
)

echo [4/6] Remote D1 tablo semasi uygulaniyor...
call npx wrangler d1 execute llinktr-db --remote --file=./schema-d1.sql

echo.
echo [5/6] Guvenli ortam sifreleri (Secrets) ayarlaniyor...
set /p SET_SECRETS="SESSION_SECRET ve ADMIN_PASSWORD simdi tanimlansin mi? (E/H) [H]: "
if /I "!SET_SECRETS!"=="E" (
  echo Lutfen en az 32 karakterlik rastgele SESSION_SECRET girin:
  call npx wrangler secret put SESSION_SECRET
  echo Lutfen Admin31 (/admin31) icin yonetici parolasi (ADMIN_PASSWORD) girin:
  call npx wrangler secret put ADMIN_PASSWORD
)

echo.
echo [6/6] Cloudflare Workers canliya gonderiliyor...
call npx wrangler deploy

echo.
echo Yayin tamamlandi!
pause
