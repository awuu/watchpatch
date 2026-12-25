; Język wybrany w instalatorze trafia do pliku obok programu.
; Aplikacja czyta go przy pierwszym starcie i nie pyta drugi raz.
!macro customInstall
  FileOpen $0 "$INSTDIR\language.txt" w
  FileWrite $0 $LANGUAGE
  FileClose $0
!macroend

; Autostart zapisuje sama aplikacja, więc usunięcie go też należy do nas.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.awuu.watchpatch"
  ${endIf}
!macroend
