@echo off
chcp 65001 > nul
title Hacim360 - Akıllı Depo & Hacim Yönetim Ekosistemi
echo ====================================================
echo      Hacim360 - Akıllı Depo & Hacim Yönetim Ekosistemi
echo ====================================================
echo.
echo [1/2] Veritabanı ve bağımlılıklar kontrol ediliyor...
python -m pip install -q flask flask-cors werkzeug
echo [2/2] Yerel web sunucusu başlatılıyor...
echo.
echo >> Sunucu adresi: http://127.0.0.1:5000
echo >> Durdurmak için pencereyi kapatabilir veya Ctrl+C yapabilirsiniz.
echo.
python app.py
pause
