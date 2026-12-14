!macro customInit
  nsExec::Exec 'taskkill /IM Civitro.exe /F'
  Sleep 500
!macroend

!macro customUnInit
  nsExec::Exec 'taskkill /IM Civitro.exe /F'
  Sleep 500
!macroend

!macro customUnInstall
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Civitro"
!macroend
