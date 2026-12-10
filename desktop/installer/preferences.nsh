# electron-builder 25.1.8 calls customInit after initMultiUser and BEFORE
# installSection/uninstallOldVersion. Protect registered old location even /D moves it.
!macro CheckRidianPreferenceSource installRoot relativePath
  ${If} ${installRoot} != ""
    System::Call 'kernel32::GetFileAttributesW(w "${installRoot}\${relativePath}\hidden_projects.json") i.r2 ?e'
    Pop $3
    ${If} $2 == -1
      # Only a missing file or path is a safe reason to skip this candidate.
      ${If} $3 != 2
      ${AndIf} $3 != 3
        StrCpy $0 1
      ${EndIf}
    ${Else}
      IntOp $2 $2 & 0x10 ; FILE_ATTRIBUTE_DIRECTORY
      ${If} $2 == 0
        StrCpy $1 1
      ${EndIf}
    ${EndIf}
  ${EndIf}
!macroend

!macro customInit
  Push $0
  Push $1
  Push $2
  Push $3
  StrCpy $0 0 ; lookup or script failure
  StrCpy $1 0 ; legacy file found
  !insertmacro CheckRidianPreferenceSource $INSTDIR "resources\backend\_internal"
  !insertmacro CheckRidianPreferenceSource $INSTDIR "resources\backend"
  !insertmacro CheckRidianPreferenceSource $perUserInstallationFolder "resources\backend\_internal"
  !insertmacro CheckRidianPreferenceSource $perUserInstallationFolder "resources\backend"
  ${If} $0 == 0
  ${AndIf} $1 == 1
    InitPluginsDir
    File /oname=$PLUGINSDIR\preserve-preferences.ps1 "${PROJECT_DIR}\installer\preserve-preferences.ps1"
    nsExec::ExecToStack '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -File "$PLUGINSDIR\preserve-preferences.ps1" -InstallDir "$INSTDIR" -PreviousInstallDir "$perUserInstallationFolder" -Destination "$APPDATA\Ridian Operator\hidden_projects.json"'
    Pop $0
    Pop $1
  ${EndIf}
  ${If} $0 != 0
    MessageBox MB_OK|MB_ICONSTOP "Project preferences could not be safely preserved. Installation stopped before removing the previous version. Both preference files remain available for recovery."
    Abort
  ${EndIf}
  Pop $3
  Pop $2
  Pop $1
  Pop $0
!macroend
