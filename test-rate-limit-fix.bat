@echo off
echo Testing Rate Limit and Dashboard Refresh Fix...
echo.

echo Starting backend and frontend...
call start-clean.bat

echo.
echo TEST INSTRUCTIONS:
echo 1. Open the application in your browser
echo 2. Login to your doctor account
echo 3. On the dashboard, click the refresh button multiple times rapidly
echo 4. Verify that:
echo    - You get a "Please wait before refreshing again" message after 2 seconds
echo    - The demo mode banner does NOT appear
echo    - Rate limiting is handled gracefully
echo    - Backend connection remains stable
echo.
echo If you see "🔌 Demo Mode: Backend offline" during rapid refresh,
echo the rate limiting is being triggered. This fix should prevent that.
echo.
echo Press any key when testing is complete...
pause > nul
