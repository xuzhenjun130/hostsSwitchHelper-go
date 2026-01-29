# AGENTS.md - hostsSwitchHelper-go

> Hosts 切换助手 - 一个使用 Go + Wails 构建的桌面应用，用于管理系统 hosts 文件

## 项目概述

这是一个跨平台桌面应用，使用 Wails v2 框架，后端使用 Go 语言，前端使用 React + Ant Design + Vite。
应用通过 Wails 绑定机制实现前后端通信，无需 HTTP 服务器。

### 技术栈
- **后端**: Go 1.20+, Wails v2, logrus
- **前端**: React 18, TypeScript, Vite, Ant Design 5, CodeMirror
- **构建**: Wails CLI

---

## 构建命令

### 安装 Wails CLI

```bash
go install github.com/wailsapp/wails/v2/cmd/wails@latest
```

### 开发模式

```bash
# 启动开发服务器（热重载）
wails dev
```

### 生产构建

```bash
# 标准构建
wails build

# 带压缩的构建
wails build -clean -upx -ldflags "-w -s"

# Windows 构建（无控制台窗口）
wails build -ldflags "-H windowsgui"
```

### 前端单独开发 (frontend 目录)

```bash
cd frontend

# 安装依赖
npm install

# 开发服务器
npm run dev

# 生产构建
npm run build
```

---

## 项目结构

```
hostsSwitchHelper-go/
├── main.go              # Wails 应用入口
├── app.go               # Go 后端逻辑，绑定到前端的方法
├── wails.json           # Wails 配置文件
├── frontend/            # 前端源码
│   ├── src/
│   │   ├── App.tsx      # 主应用组件
│   │   ├── main.tsx     # React 入口
│   │   ├── index.css    # 全局样式
│   │   ├── components/  # React 组件
│   │   │   ├── FormModal.tsx    # 添加/编辑表单弹窗
│   │   │   └── SudoModal.tsx    # sudo 密码输入弹窗
│   │   └── wailsjs/     # Wails 生成的 JS 绑定
│   │       └── go/main/App.ts   # Go 方法的 TS 类型定义
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── go.mod
└── go.sum
```

---

## 代码风格指南

### Go 代码规范

#### 导入顺序
```go
import (
    // 1. 标准库
    "context"
    "encoding/json"
    "os"
    
    // 2. 第三方库
    log "github.com/sirupsen/logrus"
    "github.com/wailsapp/wails/v2"
    
    // 3. 本地包（如有）
)
```

#### 命名规范
- **包名**: 小写单词
- **导出函数**: PascalCase，如 `GetConfig`, `AddConfig`
- **私有函数**: camelCase，如 `saveConfig`, `getRealPath`
- **结构体字段**: PascalCase + JSON tag

#### Wails 绑定方法
- 所有需要暴露给前端的方法必须是 `App` 结构体的公开方法
- 方法签名应该简洁，返回值使用 Go 原生类型或自定义结构体

### TypeScript/React 代码规范

#### 格式化
- 使用 Vite 默认配置
- 缩进: 2 空格
- 单引号字符串

#### 组件规范
```typescript
// 函数组件
const Component: React.FC<Props> = ({ prop1, prop2 }) => {
  // hooks 在顶部
  const [state, setState] = useState<Type>(initialValue);
  
  // 事件处理函数
  const handleClick = () => {};
  
  return <div />;
};

export default Component;
```

#### Wails 绑定调用
```typescript
import { GetConfig, AddConfig } from './wailsjs/go/main/App';

// 调用 Go 方法
const config = await GetConfig();
await AddConfig(newConfig);
```

---

## Wails 绑定 API

| Go 方法 | 描述 | 返回类型 |
|---------|------|----------|
| `GetConfig()` | 获取所有 hosts 配置 | `[]Config` |
| `GetHosts()` | 获取系统 hosts 文件内容 | `string` |
| `AddConfig(config)` | 添加新配置 | `error` |
| `UpdateConfig(config)` | 更新配置 | `error` |
| `DelConfig(id)` | 删除配置 | `error` |
| `NeedsSudoPassword()` | 检查是否需要 sudo 密码 | `bool` |
| `SetSudoPassword(pwd)` | 设置 sudo 密码 | `error` |

---

## 数据结构

### Config 结构体
```go
type Config struct {
    Id     string `json:"id"`
    Hosts  string `json:"hosts"`
    Name   string `json:"name"`
    Status string `json:"status"`  // "on" | "off"
    IP     string `json:"ip,omitempty"`
}
```

---

## 平台特定说明

### macOS/Linux
- 需要 sudo 权限修改 hosts 文件
- 应用启动时会弹出密码输入框

### Windows
- 需要安装 mingw-w64
- 设置环境变量 `CGO_ENABLED=1`
- 需要以管理员身份运行

---

## 开发注意事项

1. **Wails 绑定**: Go 方法通过 `Bind` 选项暴露给前端，前端通过 `wailsjs/go/main/App` 调用
2. **热重载**: 使用 `wails dev` 启动开发模式，前后端都支持热重载
3. **配置文件位置**: `~/.host/config.json`
4. **日志文件位置**: `~/.host/run.log`
5. **前端资源**: 构建时自动嵌入到二进制文件中

---

## 常见问题

### CGO 相关
Wails 依赖 CGO，确保:
- macOS: 安装 Xcode Command Line Tools
- Linux: 安装 gcc 和 gtk3/webkit2gtk 开发包
- Windows: 安装 mingw-w64，设置 `CGO_ENABLED=1`

### 权限问题
非 Windows 系统修改 hosts 需要 root 权限，应用会在启动时请求 sudo 密码。
