$p5000 = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -ErrorAction SilentlyContinue
if ($p5000 -ne $null) { Stop-Process -Id $p5000 -Force }
$p3008 = Get-NetTCPConnection -LocalPort 3008 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -ErrorAction SilentlyContinue
if ($p3008 -ne $null) { Stop-Process -Id $p3008 -Force }
Start-Process powershell -ArgumentList '-NoProfile','-Command','Set-Location "c:\Users\Isha Chawla\student\backend"; node server.js' -WindowStyle Hidden
Start-Process powershell -ArgumentList '-NoProfile','-Command','Set-Location "c:\Users\Isha Chawla\student\frontend"; $env:PORT="3008"; npm start' -WindowStyle Hidden
Start-Sleep -Seconds 8
if ((Test-NetConnection -ComputerName localhost -Port 5000).TcpTestSucceeded) { Write-Output 'BACKEND_OK' } else { Write-Output 'BACKEND_FAIL' }
if ((Test-NetConnection -ComputerName localhost -Port 3008).TcpTestSucceeded) { Write-Output 'FRONTEND_OK' } else { Write-Output 'FRONTEND_FAIL' }
