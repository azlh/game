@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在重建 游戏设定总表.xlsx ...
python tools\design-doc.py
if errorlevel 1 (
  echo.
  echo 生成失败：看上面的报错。需要 node 与 python + openpyxl。
  pause
  exit /b 1
)
echo.
echo 已更新：游戏设定总表.xlsx（更新记录见「总览与版本记录」页）
pause
