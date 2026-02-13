@echo off
echo =================================
echo   CRITICAL ISSUES DIAGNOSIS
echo =================================

echo.
echo [1/4] Checking if MongoDB is running...
netstat -an | findstr ":27017" > nul
if %errorlevel%==0 (
    echo ✅ MongoDB is running on port 27017
) else (
    echo ❌ MongoDB not found on port 27017
    echo    Please start MongoDB first
    goto :end
)

echo.
echo [2/4] Testing Backend Startup...
cd backend
echo Starting backend on port 5000...
timeout /t 2 /nobreak > nul
start /min cmd /c "node server.js"
timeout /t 3 /nobreak > nul

echo.
echo [3/4] Testing Backend Health...
cd ..
timeout /t 2 /nobreak > nul
node test-backend.js

echo.
echo [4/4] Services Status:
netstat -an | findstr ":3000"
netstat -an | findstr ":5000"

echo.
echo =================================
echo   MANUAL TESTING INSTRUCTIONS
echo =================================
echo.
echo 1. Open http://localhost:3000 in your browser
echo 2. Login as a doctor
echo 3. Test each issue:
echo.
echo   Issue 1: Go to Doctor Queue → Current patient should have "Complete" button
echo   Issue 2: Go to Patient Details → Documents should show names + delete buttons  
echo   Issue 3: Go to Patients → Search should work accurately
echo   Issue 4: Check Patient Details → Stats cards should be aligned properly
echo   Issue 5: Check Dashboard → Should show real today's revenue/appointments
echo   Issue 6: Go to Appointments → Should show visit appointments in queues
echo   Issue 7: Go to Analytics → Should show real DB data, not placeholders
echo   Issue 8: Go to Organization → Should load data without "Failed to load" error

:end
echo.
echo Press any key to exit...
pause > nul
