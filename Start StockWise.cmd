@echo off
rem Double-click to start StockWise on this computer (see start-stockwise.ps1).
title Starting StockWise
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-stockwise.ps1" %*
