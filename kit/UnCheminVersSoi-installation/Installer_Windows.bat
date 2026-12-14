@echo off
chcp 65001 >nul
title Installation de Un chemin vers Soi
echo.
echo  ==========================================================
echo     Un chemin vers Soi - installation sur Windows
echo  ==========================================================
echo.
echo  Ce programme fabrique l'installateur a partir du code source.
echo  En temps normal, il est plus simple de telecharger le fichier
echo  UnCheminVersSoi-...-win-x64.exe sur la page des versions :
echo  https://github.com/didail84/carnet-de-soi/releases
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo  [!] Node.js n'est pas installe sur cet ordinateur.
  echo      Installez la version LTS depuis https://nodejs.org/fr
  echo      puis relancez ce fichier par un double-clic.
  echo.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do set NODEV=%%v
echo  [1/4] Node.js trouve : %NODEV%
cd /d "%~dp0"
if not exist "code\package.json" (
  echo  [!] Le dossier "code" est introuvable a cote de ce fichier.
  echo      Gardez Installer_Windows.bat et le dossier "code" ensemble.
  pause
  exit /b 1
)
cd code
echo  [2/4] Telechargement des composants (quelques minutes)...
call npm ci
if errorlevel 1 (
  echo  [!] Telechargement impossible. Verifiez la connexion Internet et relancez.
  pause
  exit /b 1
)
echo  [3/4] Verification du logiciel (banc d'essai)...
call node tests\banc-noeud.js
if errorlevel 1 (
  echo  [!] Le banc d'essai a trouve une erreur : l'installation est arretee.
  echo      Envoyez une capture de cette fenetre a Didier.
  pause
  exit /b 1
)
echo  [4/4] Fabrication de l'installateur...
call npm run dist:win
if errorlevel 1 (
  echo  [!] La fabrication a echoue. Envoyez une capture de cette fenetre a Didier.
  pause
  exit /b 1
)
for %%f in (dist\*.exe) do (
  copy /y "%%f" "%USERPROFILE%\Desktop\" >nul
  echo.
  echo  Termine ! L'installateur "%%~nxf" est sur le Bureau.
  echo  Double-cliquez dessus. Si Windows affiche "Windows a protege votre ordinateur",
  echo  cliquez sur "Informations complementaires" puis "Executer quand meme".
)
echo.
pause
