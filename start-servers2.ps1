$p5000 = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -ErrorAction SilentlyContinue
if ($p5000 -ne $null) { Stop-Process -Id $p5000 -Force }
$p3008 = Get-NetTCPConnection -LocalPort 3008 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -ErrorAction SilentlyContinue
if ($p3008 -ne $null) { Stop-Process -Id $p3008 -Force }
Start-Process -FilePath node -ArgumentList 'server.js' -WorkingDirectory 'c:\Users\Isha Chawla\student\backend' -WindowStyle Hidden
Start-Process -FilePath npm -ArgumentList 'start' -WorkingDirectory 'c:\Users\Isha Chawla\student\frontend' -NoNewWindow -WindowStyle Hidden -Environment @{ PORT = '3008' }
Start-Sleep -Seconds 10
if ((Test-NetConnection -ComputerName localhost -Port 5000).TcpTestSucceeded) { Write-Output 'BACKEND_OK' } else { Write-Output 'BACKEND_FAIL' }
if ((Test-NetConnection -ComputerName localhost -Port 3008).TcpTestSucceeded) { Write-Output 'FRONTEND_OK' } else { Write-Output 'FRONTEND_FAIL' }
