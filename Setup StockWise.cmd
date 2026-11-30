@echo off
rem Double-click to run setup-stockwise.ps1 (see the comments at its top).
title StockWise setup
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-stockwise.ps1" %*
