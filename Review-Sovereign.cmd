@echo off
setlocal
set "RIDIAN_SOVEREIGN_REVIEW=1"
set "ELECTRON_RUN_AS_NODE="
set "ELECTRON=%~dp0desktop\node_modules\electron\dist\electron.exe"
if exist "%ELECTRON%" goto :launch

pushd "%~dp0"
set "COMMON_GIT="
for /f "delims=" %%G in ('git rev-parse --git-common-dir') do set "COMMON_GIT=%%G"
popd
if not defined COMMON_GIT goto :missing
set "COMMON_GIT=%COMMON_GIT:/=\%"
for %%P in ("%COMMON_GIT%\..") do set "ELECTRON=%%~fP\desktop\node_modules\electron\dist\electron.exe"
if exist "%ELECTRON%" goto :launch

:missing
echo Existing Electron runtime could not be found. The review launcher does not install dependencies.
exit /b 1

:launch
start "" "%ELECTRON%" "%~dp0desktop"
