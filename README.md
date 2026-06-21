# 非遗传承人带徒学时备案系统

## 项目简介

区县文化馆「非遗传承人带徒学时备案」系统，实现师徒关系管理、学时记录填报、年度审核归档的全流程数字化管理。

## 技术栈

- **后端**: Node.js + Express + TypeScript + Prisma ORM
- **前端**: React 18 + TypeScript + Vite + Ant Design
- **数据库**: PostgreSQL 15
- **容器化**: Docker + Docker Compose

## 业务流程

```
传承人提交带徒计划 → 馆员审核通过 → 师徒双方按月填报实操学时 → 年末馆员汇总达标情况并归档
```

## 业务规则

### 技艺门类与达标学时（Mock配置）
| 技艺门类 | 年度达标学时 |
|---------|------------|
| 剪纸 | 120 小时 |
| 陶艺 | 180 小时 |
| 曲艺 | 150 小时 |

### 学时记录规则
- 单次实操记录时长：30 ~ 240 分钟
- 同一徒弟同一天累计不超过 360 分钟
- 见证人不得与师徒任一方同名

### 归档规则
- 归档后全站该年度数据只读，无法修改
- 归档前需先生成年度审核汇总

## 角色说明

| 角色 | 权限说明 |
|------|---------|
| **传承人 (INHERITOR)** | 提交带徒计划、填报学时记录 |
| **徒弟 (APPRENTICE)** | 填报本人学时记录 |
| **馆员 (LIBRARIAN)** | 审核带徒计划、核实时学记录、年度汇总归档 |

## 快速启动

### 方式一：Docker Compose 一键启动（推荐）

```bash
# Windows
start.bat

# 或手动执行
docker-compose up --build -d
```

### 方式二：本地开发启动

```bash
# 1. 安装依赖
cd backend && npm install
cd ../frontend && npm install

# 2. 启动数据库
docker-compose up db -d

# 3. 初始化数据库
cd backend
npx prisma migrate deploy
npx ts-node src/seed.ts

# 4. 启动后端
npm run dev

# 5. 启动前端（另开终端）
cd frontend
npm run dev
```

## 访问地址

- **前端**: http://localhost:8080
- **后端API**: http://localhost:3000
- **API健康检查**: http://localhost:3000/api/health

## 测试账号

所有账号密码均为 `123456`：

| 用户名 | 角色 | 说明 |
|--------|------|------|
| librarian | 馆员 | 管理员 |
| inheritor1 | 传承人 | 剪纸 |
| inheritor2 | 传承人 | 陶艺 |
| inheritor3 | 传承人 | 曲艺 |
| apprentice1 | 徒弟 | 小明 |
| apprentice2 | 徒弟 | 小红 |

## API 接口

### 认证接口
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息

### 带徒计划
- `GET /api/plans` - 获取计划列表
- `GET /api/plans/:id` - 获取计划详情
- `POST /api/plans` - 创建带徒计划
- `PUT /api/plans/:id` - 更新带徒计划
- `POST /api/plans/:id/review` - 审核带徒计划

### 师徒关系
- `GET /api/apprenticeships` - 获取师徒关系列表
- `GET /api/apprenticeships/:id` - 获取师徒关系详情

### 学时记录
- `GET /api/training` - 获取学时记录列表
- `POST /api/training` - 创建学时记录
- `POST /api/training/:id/verify` - 核实学时记录

### 年度归档
- `GET /api/archive` - 获取归档列表
- `GET /api/archive/:year` - 获取归档详情
- `POST /api/archive/generate` - 生成年度审核汇总
- `POST /api/archive/archive` - 执行年度归档

### 配置接口
- `GET /api/config/skill-categories` - 获取技艺门类配置
- `GET /api/config/business-rules` - 获取业务规则配置

## 项目结构

```
zbx-101-1/
├── backend/                    # 后端服务
│   ├── src/
│   │   ├── config/            # 配置文件
│   │   ├── db/                # 数据库连接
│   │   ├── middleware/        # 中间件
│   │   ├── routes/            # API路由
│   │   ├── utils/             # 工具函数
│   │   ├── index.ts           # 入口文件
│   │   └── seed.ts            # 种子数据
│   ├── prisma/                # Prisma ORM
│   │   ├── schema.prisma      # 数据模型
│   │   └── migrations/        # 数据库迁移
│   ├── Dockerfile
│   ├── docker-entrypoint.sh
│   └── package.json
├── frontend/                   # 前端应用
│   ├── src/
│   │   ├── pages/             # 页面组件
│   │   ├── layouts/           # 布局组件
│   │   ├── services/          # API服务
│   │   ├── store/             # 状态管理
│   │   ├── types/             # TypeScript类型
│   │   ├── utils/             # 工具函数
│   │   └── main.tsx           # 入口文件
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml          # Docker编排
├── start.bat                   # Windows启动脚本
└── README.md
```

## 数据库模型

- **User**: 用户表（传承人、徒弟、馆员）
- **ApprenticeshipPlan**: 带徒计划表
- **Apprenticeship**: 师徒关系表
- **TrainingRecord**: 学时记录表
- **YearlyArchive**: 年度归档表
- **YearlyReview**: 年度审核汇总表

## 常用命令

```bash
# 查看服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend

# 停止服务
docker-compose down

# 重启服务
docker-compose restart

# 重新构建
docker-compose build
```

## 业务操作指南

### 1. 传承人提交带徒计划
1. 使用传承人账号登录
2. 进入「带徒计划」页面
3. 点击「新建带徒计划」
4. 填写徒弟姓名、技艺门类、计划学时、年度
5. 提交等待审核

### 2. 馆员审核带徒计划
1. 使用馆员账号登录
2. 进入「计划审核」页面
3. 查看待审核计划
4. 点击「通过」或「拒绝」
5. 填写审核意见（可选）

### 3. 师徒双方填报学时
1. 使用传承人或徒弟账号登录
2. 进入「学时记录」页面
3. 点击「填报学时」
4. 选择师徒关系、日期、时长、见证人
5. 提交记录

### 4. 馆员核实时学记录
1. 使用馆员账号登录
2. 进入「学时记录」页面
3. 查看待核实记录
4. 点击「核实」确认记录

### 5. 年度汇总归档
1. 使用馆员账号登录
2. 进入「年度归档」页面
3. 点击「生成审核汇总」选择年度
4. 确认汇总数据无误后点击「归档」
5. 归档后该年度数据只读

## 技术亮点

1. **前后端分离**: 清晰的前后端职责划分
2. **类型安全**: 全栈TypeScript开发
3. **ORM映射**: Prisma提供类型安全的数据库访问
4. **容器化部署**: Docker Compose一键启动
5. **权限控制**: 基于角色的访问控制(RBAC)
6. **数据校验**: Zod提供严格的入参校验
7. **状态管理**: Zustand轻量级状态管理
8. **审计追踪**: 所有操作记录创建人、时间、状态
