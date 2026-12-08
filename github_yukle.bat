@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title llinktr.com - GitHub'a Yukle

cd /d "%~dp0"

echo ========================================================
echo   llinktr.com (Cloudflare Workers + D1) - GitHub Yukleme
echo ========================================================
echo.

where git >nul 2>nul
if errorlevel 1 (
  echo [HATA] Bilgisayarda Git kurulu degil. https://git-scm.com adresinden kurun.
  pause
  exit /b 1
)

if not exist ".git" (
  echo [1/4] Git deposu baslatiliyor...
  git init -b main
)

git branch -M main >nul 2>nul

echo [2/4] Dosyalar kontrol ediliyor (.gitignore ile gizli/gecici dosyalar haric tutulur)...
git add -A

git diff --cached --quiet
if errorlevel 1 (
  git commit -m "llinktr-cloudflare guncellemesi"
) else (
  echo Degisiklik yok veya ilk commit zaten hazir.
)

echo.
set "CURRENT_REMOTE="
for /f "delims=" %%R in ('git remote get-url origin 2^>nul') do set "CURRENT_REMOTE=%%R"

if defined CURRENT_REMOTE (
  echo Mevcut GitHub baglantisi: !CURRENT_REMOTE!
  set /p CHANGE_REMOTE="Degistirmek ister misiniz? (E/H) [H]: "
  if /I "!CHANGE_REMOTE!"=="E" set "CURRENT_REMOTE="
)

if not defined CURRENT_REMOTE (
  echo.
  echo Ornek adres: https://github.com/kullaniciadin/llinktr-cloudflare.git
  set /p REPO_URL="GitHub depo (repository) linkinizi yapistirin: "
  if "!REPO_URL!"=="" (
    echo [IPTAL] Depo adresi girilmedi.
    pause
    exit /b 1
  )
  git remote remove origin >nul 2>nul
  git remote add origin "!REPO_URL!"
)

echo.
echo [3/4] GitHub'a gonderiliyor (branch: main)...
git push -u origin main
if errorlevel 1 (
  echo.
  echo [UYARI] Push sirasinda hata olustu. GitHub oturumunuzu veya depo URL'sini kontrol edin.
  pause
  exit /b 1
)

echo.
echo [4/4] BASARILI! Kodlar guvenle GitHub'a yuklendi.
echo Simdi CLOUDFLARE_YAYIN_REHBERI.md icindeki Adim 2-3 ile Cloudflare'e baglayabilirsiniz.
echo.
pause
