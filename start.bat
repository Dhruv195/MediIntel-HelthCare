@echo off
echo 🏥 Starting MediIntel - Frontend Only
echo =====================================
echo.
echo Since Docker is not installed, starting frontend in demo mode...
echo.

cd frontend
echo Installing dependencies...
call npm install

echo.
echo Starting React development server...
echo Frontend will be available at: http://localhost:3000
echo.
echo Demo Mode Features:
echo - Landing page works fully
echo - Login/Register work with demo data
echo - Navigation and UI components functional
echo - No backend/database required
echo.
echo Press Ctrl+C to stop the server
echo.

call npm start

pause