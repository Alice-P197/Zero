# Zero

Zero 是一个 Windows 桌面 AI 智能体。它没有把能力关在聊天窗口里：桌面上的光球接收语音或文字，调用浏览器、终端、文件、代码与光学工具，把过程组织成可继续操作的**液态 UI**。

本仓库是 Zero 的官方发布页与下载入口，不包含应用源码。

- 官网：[https://alice-p197.github.io/Zero/](https://alice-p197.github.io/Zero/)
- 最新版本：[Releases](https://github.com/Alice-P197/Zero/releases/latest)
- 相关产品：[蓝灵 BlueSpirit 官网](https://alice-p197.github.io/BlueSpirit/)

## 下载

| 版本 | 文件 | 说明 |
| --- | --- | --- |
| 安装版（约 677 MB） | [`Zero-Setup.exe`](https://github.com/Alice-P197/Zero/releases/latest/download/Zero-Setup.exe) | 安装到本机，创建开始菜单和桌面快捷方式，可从 Windows 设置中卸载 |
| 便携版（约 677 MB） | [`Zero-Portable.exe`](https://github.com/Alice-P197/Zero/releases/latest/download/Zero-Portable.exe) | 单个 exe，双击运行，不写安装目录，适合移动硬盘或临时机器 |
| 校验 | [`SHA256SUMS.txt`](https://github.com/Alice-P197/Zero/releases/latest/download/SHA256SUMS.txt) | 两个安装包的 SHA256 |

系统要求：Windows 10 / Windows 11，64 位。首次启动需要配置你自己的模型 API Key。

### 安装包自带什么

发布包不是“只有壳”的安装器。以下运行时随包分发，目标机器不需要预装 Python、Optiland 或 PowerShell 7：

- Python 3.12.16（嵌入式发行版）
- NumPy 2.4.1、SciPy 1.17.0、Matplotlib 3.10.8
- Optiland 0.6.1
- VTK 9.6.0（原生三维布局）
- PowerShell 7.7.1（找不到时回退到 Windows PowerShell）
- Electron 内置 Node.js
- FFmpeg（视频与音频处理）
- 本地语音模型与 Zero 的默认知识库

MATLAB 不随包分发。检测到本机已安装 MATLAB 时，Zero 可以调用它；没有 MATLAB 不影响内置光学引擎与其余功能。

## 第一次启动

1. 安装或双击便携版，启动 Zero。
2. 右键桌面上的 Zero 光球，选择「设置」。
3. 在「模型与密钥」里填写一个提供商的 API Key。支持 DeepSeek、OpenAI、Anthropic、Google Gemini、任意 OpenAI 兼容接口与本地 Ollama。
4. 回到光球，用语音或文字开始任务。

API Key 使用 Windows DPAPI 加密后保存在本机，不会写进安装包、仓库或日志。发布包不包含任何可用的 Key。

## 能力

### 1. 桌面智能体

- 语音唤醒、语音输入、文字输入三种入口。
- 工具链可连续执行：网页搜索与抓取、文件读写、终端、PowerShell、Python/Node 代码、截图、桌面控制、浏览器操作。
- 工具调用有步骤、耗时、状态和失败原因；支持中途停止、审批和继续。
- 每个会话独立目录，图片、报告、数据和代码产物按任务归档。
- 支持技能（Skills）与 MCP 服务扩展；可以安装自己的技能，不需要改应用代码。
- 感知上下文与 token 消耗；长会话可压缩，压缩策略在设置里可调。

### 2. 液态 UI

Zero 不把结果固定成某一种模板。模型可以按任务现场构建单页快应用：

- 任意 HTML / CSS / JavaScript 布局与控件，包括滑块、开关、下拉框、表格、图表、视频播放器与自定义交互。
- 支持多轮原位修改：`ui_state` 读取当前结构，`ui_patch` 只改需要改的部分，不整页重建。
- 界面库自动保存可复用模板；新任务可以调用已保存的界面。
- 四种构建动效：光点、液滴、晶格、光圈。界面从空无中长出，而不是直接弹出一个矩形。
- 数据图表使用 Canvas 原生绘制，支持缩放、平移、悬停读数与弹出大窗。
- 界面里的应用通过受限 postMessage 桥调用 Agent、文件和打开路径，不暴露任意系统工具。

### 3. 光学工作台

Zero 内置独立的光学引擎，不依赖 BlueSpirit 运行：

- Optiland 0.6.1 作为计算核心，读取 Optiland 文档、ZMX 与 Zero 镜头 JSON。
- **1000 支主镜头**：Optiland 原生样例与 OCAD / LensVIEW 处方，覆盖成像、广角、反射、目视、变焦、红外等类别。
- **51 项原生分析**：布局、点列图、MTF、PSF、Seidel、Zernike、场曲、畸变、包围能量、公差等；数据来自 Optiland 计算，不是占位图。
- 原生二维布局、点列图、MTF 等图表可交互：滚轮缩放、拖动、悬停读取、弹出大窗口。
- 三维布局使用 Optiland 的 VTK 渲染路径，支持旋转、平移、缩放与标准视角。
- 支持镜头设计、优化、公差、镀膜（ThinFilmStack）与 DOE 标量传播。
- 支持 ZMX 导入与导出，可与 Zemax 工作流交换处方。

镜头库只随包提供 1000 条主库，完整商业镜头库不随安装包或本仓库发布。镜头库保留扩展能力：把符合 Zero 文档格式的镜头 JSON 放进：

```text
Documents\Zero Lens Library
```

应用会把它作为用户镜头目录读取。也可以从应用内导入镜头文件。

### 4. 知识与技能

- 内置光学与工程知识库，按标题切块，BM25 + 向量检索混合，回答带来源。
- 可导入自己的 Markdown、PDF 与文本资料。
- 技能目录、MCP 服务器、命令都可以在设置里增删。
- 知识库面板是独立窗口，不占用液态 UI。

### 5. 语音与本地模型

- 本地语音识别与唤醒，不依赖云端语音服务。
- 回复可以语音朗读；模型回复、思考过程与工具链分开显示。
- 本地模型（Ollama）与云端模型可以同时配置，按需切换。

## 隐私

- 会话、产物、记忆与知识库默认保存在本机。
- 只有调用模型、搜索或你明确配置的外部服务时，相应请求内容才会离开本机。
- API Key 使用 Windows DPAPI 加密保存在用户目录。
- 官网不加载访问统计脚本，不使用第三方追踪。
- 应用不包含遥测上传；日志保留在本机，可在设置中查看。

## 与 BlueSpirit 的关系

Zero 与 BlueSpirit 是两个独立产品：

- BlueSpirit 是光学设计工作台，官网为 [https://alice-p197.github.io/BlueSpirit/](https://alice-p197.github.io/BlueSpirit/)。
- Zero 是桌面 Agent 与液态 UI 运行时，内置自己的光学引擎与 1000 条主镜头库。
- 两者可以互相导入 ZMX / 镜头处方；Zero 不依赖 BlueSpirit 的安装目录或 Python 环境运行。

## 常见问题

**安装后还需要装 Python 吗？**  
不需要。Python、Optiland、VTK、PowerShell 7、FFmpeg 与 Node 都在发布包里。

**没有网络能用吗？**  
可以启动和使用本地功能。调用云端模型、网页搜索或在线服务时需要网络；本地 Ollama 模型可以离线推理。

**为什么第一次回答提示没有 API Key？**  
发布包不包含任何 Key。右键光球打开设置，在「模型与密钥」里填写你自己的 Key。

**镜头库为什么只有 1000 条？**  
完整商业镜头库是独立资源，不随公开安装包分发。随包 1000 条主库覆盖主要类别，并保留用户目录扩展。

**这个仓库有源码吗？**  
没有。仓库只包含官网、说明、许可证与发布说明；安装包是构建产物。

**支持 macOS / Linux 吗？**  
当前发布包只面向 Windows 10/11 x64。

## 校验与问题反馈

下载后可用 `SHA256SUMS.txt` 校验文件完整性。问题、建议与镜头库扩展格式讨论请走 GitHub Issues。

## 许可证

本仓库中的官网文案、页面代码与文档以 MIT 许可证发布，见 [LICENSE](LICENSE)。Zero 应用本体的使用条款以安装包内说明为准；仓库不包含应用源码。
