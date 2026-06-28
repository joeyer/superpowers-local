# Superpowers（本地增强版 · superpowers-local）

这是 [Superpowers](https://github.com/obra/superpowers) 的一个 fork。在原版「一整套可组合技能 + 自动触发引导，让编码 agent 按软件工程方法论工作」的基础上，**新增了一套浏览器验证闭环**：开发前端功能时，自动用真实浏览器验证、捕获报错，并走 TDD 修复回环。

> 简单说：原版让 agent 会「想清楚再写、按计划写、先测后写」；本 fork 再加一层「前端改完，自动开浏览器看它是不是真的能用」。

---

## 这个 fork 多了什么

在原版 14 个核心技能之外，新增：

- **`browse/` 浏览器驱动（L1）** —— 移植自 gstack 并去除其私有依赖。一个常驻的 Playwright/Chromium 守护进程 + 瘦 CLI（`$B`），全程走 Bash + stdout（**不是 MCP**）。带可访问性快照 `@ref`、截图、console/network 捕获、未捕获异常捕获。
- **`skills/browser-control`（L2）** —— 教 agent 怎么驱动浏览器（daemon 生命周期、`snapshot → @ref → click` 纪律、采证）。
- **`skills/browser-verification`（L3）** —— 闭环验证技能：前端检测 → 取验收标准 → 驱动浏览器 → 失败走 `systematic-debugging` + TDD → 回环重验 → 交给 `verification-before-completion`。
- **`verification-before-completion`** 已接线：前端改动在「宣称完成前」会被引导去做浏览器验证。

两个关键默认行为：

1. **默认先用你已经打开的浏览器**（复用登录态），连不上才启动新浏览器。
2. **只对前端项目触发**：自动三档检测（前端 / 非前端 / 不确定），后端 / CLI / 库项目会静默跳过。

---

## 安装

技能部分（方法论 + 浏览器验证技能）按 Claude Code 插件安装即可；**浏览器驱动**需要额外构建一次。

> ⚠️ **本 fork 没有发布到任何 Claude Code 市场**（既不在官方 `claude-plugins-official`，也不在 `obra/superpowers-marketplace`）。因此**不能**用 `/plugin install superpowers@claude-plugins-official` 这类命令安装。只能从**本地目录**或**这个 git fork** 安装，方式如下。

### 1. 作为 Claude Code 插件

**方式 A · 本地目录（推荐，项目级、不污染全局）**

在目标项目的 `.claude/settings.json` 里把本仓库当作本地 marketplace 注册并启用：

```json
{
  "extraKnownMarketplaces": {
    "superpowers-local": {
      "source": { "source": "local", "path": "D:/agent/skills/superpowers-local" }
    }
  },
  "enabledPlugins": {
    "superpowers@superpowers-local": true
  }
}
```

> - 路径用正斜杠（Windows 也是）。技能与 SessionStart 引导只在该项目生效。
> - 这里 `superpowers-local` 是你在 settings 里**自取**的市场标识；`superpowers` 是插件名（来自 `.claude-plugin/plugin.json`）。本地目录源用的是你取的这个键名，所以 `superpowers@superpowers-local` 成立。

**方式 B · 从 git fork 安装**

```bash
/plugin marketplace add joeyer/superpowers-local
/plugin install superpowers@superpowers-local
```

> 市场名 `superpowers-local` 来自仓库 `.claude-plugin/marketplace.json` 的 `name` 字段；插件名 `superpowers` 来自 `plugin.json`。

只要 SessionStart 引导加载了，技能就会按需自动触发，平时不用手动调。

### 2. 构建浏览器驱动（用到浏览器验证时）

在仓库根目录跑一次：

```bash
./setup
```

它会：`bun install` → 构建 Windows 用的 Node 守护进程 bundle（`browse/dist/server-node.mjs`）→ 安装 Chromium。

> `browse/dist/` 是**构建产物**，已被 gitignore；克隆后跑 `./setup`（或 `bun run build:browse`）即可重新生成。源是 `browse/src/` + 构建脚本。

### 运行要求（仅浏览器验证需要）

- [Bun](https://bun.sh)、Node
- Chromium（`./setup` 安装），**或**系统 Chrome / Edge（用 `SUPERPOWERS_CHROMIUM_PATH` 指过去，免下载）

---

## 浏览器验证：怎么用

通常你**什么都不用做**——开发前端功能、临到「说它好了」时，`browser-verification` 会自动介入。它的流程：

```
前端三档检测
  ├─ 非前端 → 静默跳过（交回 CLI 验证）
  ├─ 不确定 → 问你
  └─ 前端 → 解析 URL/dev server → 取验收标准（有 spec 用 spec，无则自发现+问）
            → 驱动浏览器逐条验 + 采证（截图/console/network）
            → 有失败：systematic-debugging + TDD（先写复现测试）→ 修 → 回环重验
            → 全过 + console 干净 → 交给 verification-before-completion
```

### 让它用你「已经登录好」的浏览器

驱动**默认**会先找一个开着调试端口的浏览器并连上去，复用其登录态：

```bash
# 你这样启动一次浏览器（已开的标签、cookie、登录态都会被复用）
chrome --remote-debugging-port=9222 --user-data-dir=<你的 profile>
```

连上后它会**接管你已开的标签**（`$B tabs` / `$B tab <id>` 可列/切），但会**另开一个自己的工作标签**，不会把你正在看的页面冲掉；结束时只**断开、不关你的浏览器**。

### 环境变量开关

| 变量 | 作用 |
|---|---|
| `SUPERPOWERS_CHROMIUM_PATH` | 指向系统 Chrome/Edge（启动模式下用它，免下载 Chromium） |
| `SUPERPOWERS_CDP_ENDPOINT` | 显式指定要连接的浏览器端点（如 `http://localhost:9222`） |
| `SUPERPOWERS_CDP_PORTS` | 自动探测的端口（默认 `9222`，可逗号分隔多个） |
| `SUPERPOWERS_NO_CDP=1` | 跳过「连已有浏览器」，强制启动新浏览器 |

### 直接手动驱动浏览器

```bash
B="bun run browse/src/cli.ts"
$B goto https://example.com   # 首次自动起 daemon
$B snapshot                   # 可访问性树 + @e 引用
$B click @e3
$B console --errors           # 含未捕获异常
$B screenshot out.png
$B stop                       # 启动模式：关浏览器；连接模式：仅断开
```

完整命令见 `skills/browser-control/references/browser-commands.md`。

---

## 基本工作流

```
brainstorming → using-git-worktrees → writing-plans
  → subagent-driven-development / executing-plans → test-driven-development
  → browser-verification（仅前端）→ verification-before-completion
  → requesting-code-review → finishing-a-development-branch
```

技能在每一步前自动检查并触发——是强制的流程，不是建议。

---

## 技能清单

**核心方法论（继承自原版）**
- 测试：`test-driven-development`
- 调试：`systematic-debugging`、`verification-before-completion`
- 协作：`brainstorming`、`writing-plans`、`executing-plans`、`subagent-driven-development`、`dispatching-parallel-agents`、`requesting-code-review`、`receiving-code-review`、`using-git-worktrees`、`finishing-a-development-branch`
- 元：`writing-skills`、`using-superpowers`

**本 fork 新增**
- `browser-control` —— 驱动真实浏览器（引擎层）
- `browser-verification` —— 前端改动的浏览器自闭环验证

---

## 开发与测试

```bash
./setup                 # 安装依赖 + 构建驱动 + 装 Chromium
bun run test:browse     # 驱动测试（Windows 上会跳过进程内浏览器测试，见下）
bun run build:browse    # 仅重建 Node 守护进程 bundle
```

平台说明：

- **macOS / Linux**：守护进程直接用 bun 从 `browse/src` 跑，不需要 `browse/dist/`。
- **Windows**：bun 无法在进程内驱动 Playwright（`oven-sh/bun#4253`），所以守护进程以 Node bundle（`browse/dist/server-node.mjs`）方式运行；进程内浏览器测试在 Windows 上会跳过，跨平台的端到端用例是 `smoke-e2e.test.ts`。

---

## 致谢与许可

- 上游：[Superpowers](https://github.com/obra/superpowers)，由 [Jesse Vincent](https://blog.fsck.com) 与 [Prime Radiant](https://primeradiant.com) 构建。
- 浏览器驱动移植自 [gstack](https://github.com/garrytan/gstack) 的 `browse`，已去除其私有依赖。
- 许可：MIT（见 `LICENSE`）。

> 遥测：原版在 brainstorming 的可视化伴随功能里会加载一个带版本号的 logo。设环境变量 `SUPERPOWERS_DISABLE_TELEMETRY` 为任意真值可关闭（也遵循 Claude Code 的 `DISABLE_TELEMETRY`）。
