!macro customInit
  nsExec::Exec 'taskkill /IM Civitro.exe /F'
  Sleep 500
!macroend

!macro customInstall
  ; restos del instalador de la 1.0
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Civitro"
  DeleteRegKey HKCU "Software\Civitro"
  Delete "$INSTDIR\Desinstalar Civitro.exe"
  RMDir /r "$SMPROGRAMS\Civitro"
!macroend

!macro customUnInit
  nsExec::Exec 'taskkill /IM Civitro.exe /F'
  Sleep 500
!macroend

!macro customUnInstall
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Civitro"
!macroend
