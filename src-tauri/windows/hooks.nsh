; Grieta Coach installer hooks (Tauri NSIS template).
;
; Everything the app writes lives in its install folder (<install>\data), never in the user
; profile, so the folder is never under %USERPROFILE% (AppData included): the default is
; C:\Riot Games\Grieta Coach. Updates reinstall into the current folder.
;
; These hooks touch only this app's own folder: an installed LoL Helper (the project this one is
; forked from) is left alone.
;
; This file is included before the template defines PRODUCTNAME, so names are spelled out.

!include LogicLib.nsh

; A folder inside the user profile (the template's default) becomes C:\Riot Games\Grieta Coach.
!macro GRIETACOACH_SAFE_DIR
  StrLen $R2 "$PROFILE\"
  StrCpy $R3 "$INSTDIR\" $R2
  ${If} $R3 == "$PROFILE\"
    StrCpy $INSTDIR "C:\Riot Games\Grieta Coach"
  ${EndIf}
!macroend

; The wizard suggests the safe folder before its directory page.
!define MUI_CUSTOMFUNCTION_GUIINIT GrietaCoachGuiInit
Function GrietaCoachGuiInit
  !insertmacro GRIETACOACH_SAFE_DIR
FunctionEnd

!macro NSIS_HOOK_PREINSTALL
  ; Also covers silent installs and a folder typed into the wizard. The template already created
  ; the folder it had; when it is redirected, that empty folder goes again (RMDir keeps a
  ; non-empty one).
  StrCpy $R4 $INSTDIR
  !insertmacro GRIETACOACH_SAFE_DIR
  ${If} $R4 != $INSTDIR
    RMDir $R4
  ${EndIf}
  SetOutPath $INSTDIR
!macroend

; Settings, history and the downloaded database go only on a real uninstall where the player
; ticked "Delete the application data"; updates always keep them.
!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $UpdateMode <> 1
  ${AndIf} $DeleteAppDataCheckboxState = 1
    RMDir /r "$INSTDIR\data"
  ${EndIf}
  RMDir "$INSTDIR"
!macroend
