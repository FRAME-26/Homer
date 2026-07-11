# Autonomous AI Production Director

> 自主AI制作导演 — 黑客松MVP项目

## 项目概述

打通"手机摄像头 → 后端信令 → 导播台预览"的生死线。基于四层架构：

- **Capture**（采集）：浏览器 `getUserMedia` 获取摄像头视频
- **Platform**（实时平台）：FastAPI WebSocket 信令 + SQLite 存储
- **AI & Direction**（决策）：模拟AI导演，2.5秒防抖切换
- **Production**（制作）：Next.js 导播台 Multiview

## 项目结构

```
/
├── packages/
│   ├── frontend/           # Next.js 14 导播台 + 采集页
│   │   └── app/
│   │       ├── camera/     # 摄像头采集页 (?role=camera)
│   │       └── director/   # 导播台操作台 (?role=director)
│   ├── backend/            # FastAPI 信令 + API + SQLite
│   │   └── app/
│   │       ├── api/        # REST 路由
│   │       ├── models/     # SQLAlchemy 模型
│   │       ├── services/   # 导演规则引擎
│   │       └── websocket/  # 信令管理
│   └── ai-service/         # 推理服务（MVP占位）
│       └── src/
├── docker-compose.yml
└── README.md
```

## 快速开始（开发环境）

### 前置要求

- Node.js >= 18
- pnpm（`npm install -g pnpm`）
- Python >= 3.10
- Poetry（`pip install poetry`）

### 1. 启动后端

```bash
cd packages/backend
poetry install
poetry run uvicorn app.main:app --reload --port 8000
```

后端运行在 `http://localhost:8000`

### 2. 启动前端

```bash
# 在项目根目录
pnpm install
pnpm dev
```

前端运行在 `http://localhost:3000`

### 3. 启动 AI 服务（可选，MVP占位）

```bash
cd packages/ai-service
pip install -r requirements.txt
python -m src.main
```

AI服务运行在 `http://localhost:8001`

### 4. 使用 Docker Compose（一键启动）

```bash
docker-compose up -d
```

## 访问方式

| 页面 | URL | 说明 |
|------|-----|------|
| 首页 | `http://localhost:3000` | 角色选择 + 房间号输入 |
| 摄像头采集 | `http://localhost:3000/camera?room_id=xxx` | 打开摄像头推流 |
| 导播台 | `http://localhost:3000/director?room_id=xxx` | Multiview 多画面 |

## 使用流程

1. 打开首页，输入房间号（如 `room1`）
2. 点击"加入为摄像头" → 允许摄像头权限 → 输入摄像机标签（如"主讲人"）→ 点击连接
3. 新开一个标签页，输入相同房间号，点击"加入为导播"
4. 导播台显示 Multiview 网格（MVP阶段使用模拟画面）
5. 点击"手动切换"按钮切换主画面
6. 开启"AI自动模式"开关，主画面每2.5秒自动切换

## 架构说明

### 四层分离

```
Camera (Capture) → WebSocket (Platform) → Director Engine (AI) → Operator Console (Production)
```

### 代码注释规范

- `Core Infrastructure` — 核心基础设施代码，生产环境可用
- `MVP Placeholder` — MVP占位实现，后续需要替换

### 数据库表

- `sessions` — 直播房间
- `cameras` — 摄像头设备
- `director_decisions` — AI导演决策记录

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Next.js 14 + TypeScript + TailwindCSS |
| 后端 | FastAPI + SQLAlchemy + SQLite |
| AI | Python 3.10+（预留ONNX接口） |
| 实时通信 | WebSocket（信令）+ WebRTC（视频） |

## 后续规划（非MVP范围）

- [ ] 跨摄像头身份识别（Re-ID）
- [ ] 虚拟PTZ裁切
- [ ] 物理云台控制
- [ ] OBS自动控制
- [ ] ONNX模型集成
- [ ] PostgreSQL迁移
- [ ] 本地录制/回放