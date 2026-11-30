@echo off
rem Double-click to run backup-stockwise.ps1 (see the comments at its top).
title StockWise backup
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0backup-stockwise.ps1" %*
