@echo off
echo ========================================
echo  非遗传承人带徒学时备案系统
echo  Intangible Cultural Heritage System
echo ========================================
echo.
echo [1/4] 停止现有容器...
docker-compose down
echo.
echo [2/4] 构建并启动服务...
docker-compose up --build -d
echo.
echo [3/4] 等待服务启动...
timeout /t 15 /nobreak > nul
echo.
echo [4/4] 服务启动完成！
echo.
echo ========================================
echo  前端地址: http://localhost:8080
echo  后端API: http://localhost:3000
echo  数据库: localhost:5432 (user: postgres, pass: password)
echo ========================================
echo.
echo 测试账号（密码均为 123456）：
echo   - 馆员: librarian / 123456
echo   - 传承人(剪纸): inheritor1 / 123456
echo   - 传承人(陶艺): inheritor2 / 123456
echo   - 传承人(曲艺): inheritor3 / 123456
echo   - 徒弟1: apprentice1 / 123456
echo   - 徒弟2: apprentice2 / 123456
echo.
echo 查看日志: docker-compose logs -f
echo 停止服务: docker-compose down
echo.
pause
start http://localhost:8080
