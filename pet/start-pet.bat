@echo off
rem 起司桌宠启动脚本（双击即可运行）
chcp 65001 >nul
cd /d "%~dp0"
rem 关键：删除 ELECTRON_RUN_AS_NODE，否则 Electron 会以纯 Node 模式运行
set "ELECTRON_RUN_AS_NODE="
rem 关键：--no-sandbox 必须加！本机 Chromium 沙箱起不来会导致渲染进程被杀（窗口空白）
rem 无 GPU 环境组合拳：软件渲染，透明窗口照常显示
node_modules\electron\dist\electron.exe --no-sandbox --disable-gpu --in-process-gpu --use-angle=swiftshader --disable-gpu-compositing .
