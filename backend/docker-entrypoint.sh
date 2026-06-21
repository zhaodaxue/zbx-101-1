#!/bin/sh
set -e

echo "🔄 等待数据库启动..."
sleep 5

echo "📊 运行数据库迁移..."
npx prisma migrate deploy

echo "🌱 初始化种子数据..."
npx ts-node --transpile-only src/seed.ts || echo "⚠️  种子数据已存在，跳过初始化"

echo "🚀 启动服务器..."
exec node dist/index.js
