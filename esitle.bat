@echo off
title Kovan Portal - iki bilgisayari esitle
cd /d "%~dp0"
echo 1) GitHub'daki son hal (laptoptaki kategori panelleri) aliniyor...
git fetch origin || goto hata
git reset --mixed origin/umraniye-temelli || goto hata
git checkout origin/umraniye-temelli -- src/app/firmalar/page.tsx src/app/globals.css src/app/page.tsx src/components/KategoriGruplari.tsx src/components/KategoriSekmeleri.tsx src/lib/kategoriGruplari.ts || goto hata
echo.
echo 2) Bu bilgisayardaki degisiklikler kaydediliyor (kategori resmi, sol menu renkleri)...
git add .gitignore "src/app/firma/[id]/page.tsx" src/components/SidebarClient.tsx || goto hata
git commit -m "Firma detayinda resim yoksa kategori resmi; sol menu koyu renkler; rar/zip GitHub disinda"
echo.
echo 3) GitHub'a gonderiliyor...
git push origin umraniye-temelli || goto hata
echo.
echo Tamam. Sunucu yeniden baslatiliyor...
start "" wscript "%~dp0sunucu-arkaplan.vbs"
git status -sb
git log -3 --oneline
echo.
pause
exit /b
:hata
echo.
echo Bir hata oldu. Bu pencerenin ekran goruntusunu Claude'a gonderin.
pause
