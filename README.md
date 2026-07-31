# Ceramix Forge

Ceramix Forge 是一个面向创新应用竞赛的参数化 3D 器物设计原型。用户输入自然语言或上传参考图后，系统把设计意图转换为可编辑的杯体参数，在浏览器中实时预览，并导出 STL、OBJ 或 GLB 文件。

当前主流程完全在浏览器端运行，不依赖本地 GPU 或大型图生 3D 模型；Hunyuan3D、Modly、Gemini 和 SiliconFlow 相关代码属于可选实验接口。

## 核心能力

| 能力 | 当前实现 |
| --- | --- |
| 自然语言生成 | 通过本地语义规则识别器型、尺寸、材质、颜色、杯盖、耳朵、吸管、把手和表面纹样 |
| 参考图处理 | 在浏览器缩小图片并提取主色，将颜色应用到当前方案 |
| 参数化编辑 | 支持高度、上下半径、壁厚、材质、器型、口沿、底足、把手、杯盖和装饰参数 |
| 实时预览 | React Three Fiber + Three.js 生成可旋转的 3D 模型 |
| CAD 导出 | OpenJSCAD 构造实体几何生成二进制 STL |
| 通用格式导出 | Three.js 导出 OBJ 与 GLB |
| 设计说明 | 根据参数生成标签、创意/实用/制造评分、制造提示和风险提示 |
| 候选方案 | 在当前浏览器会话中保存并切换多个设计方案 |

## 主流程

```mermaid
flowchart LR
    A[自然语言描述] --> B[本地语义解析]
    C[参考图片] --> D[浏览器提取主色]
    D --> B
    B --> E[CupConfig 参数]
    E --> F[Three.js 实时预览]
    E --> G[OpenJSCAD CSG]
    F --> H[OBJ / GLB]
    G --> I[二进制 STL]
    E --> J[评分、制造说明、风险提示]
```

## 可表达的设计参数

`src/types.ts` 定义了核心 `CupConfig`：

- 器型：锥形、直筒、圆润、收腰、碗形、花瓶形。
- 材质：陶瓷、玻璃、金属、哑光塑料。
- 口沿与底足：平口、卷边、外翻；平底、圈足、托碟。
- 把手：侧把、尾巴形、心形、丝带形。
- 杯盖装饰：平盖/圆盖、猫耳/兔耳/熊耳、圆钮/宝石钮、吸管。
- 表面：纯色、斑点、色带、竖向纹理、正面图案。
- 尺寸：高度、顶部半径、底部半径和壁厚。

所有外部或本地生成的参数都会先经过 `sanitizeCupConfig` 限幅和枚举校验，再进入渲染与导出流程。

## 技术栈

- React 19、TypeScript、Vite 6
- Three.js、React Three Fiber、Drei
- OpenJSCAD modeling 与 STL serializer
- Tailwind CSS 4、Motion、Lucide React
- 可选：Google GenAI、SiliconFlow、Modly、Hunyuan3D-2

## 快速开始

需要 Node.js 20 或更高版本。

```powershell
git clone https://github.com/wkqcser/ceramix-forge.git
cd ceramix-forge
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`。不配置任何 API Key 也可以使用本地参数化生成、预览和导出功能。

上传前验证：

```powershell
npm run lint
npm run build
```

## 可选环境变量

复制 `.env.example` 为 `.env.local`，只填写你确实要测试的服务：

```powershell
Copy-Item .env.example .env.local
```

| 变量 | 用途 | 是否必需 |
| --- | --- | --- |
| `SILICONFLOW_API_KEY` | Vite 开发服务器代理文字生成参考图请求 | 否 |
| `SILICONFLOW_IMAGE_MODEL` | SiliconFlow 图片模型名称 | 否 |
| `SILICONFLOW_API_BASE` | 浏览器调用的代理路径 | 否 |
| `HUNYUAN3D_API_URL` | 本地 Hunyuan3D API 地址 | 否 |
| `MODLY_API_URL` | Modly 图像转 3D 服务地址 | 否 |
| `MODLY_MODEL_ID` | Modly 模型名称 | 否 |
| `APP_URL` | 可选的应用地址配置 | 否 |

`.env.local` 已被 Git 忽略。API Key 不能写入 README、代码或 `.env.example`。

## 可选的 AI/图生 3D 接口

| 接口 | 代码位置 | 当前角色 |
| --- | --- | --- |
| SiliconFlow | `src/lib/pipeline.ts` | 文字生成参考图片；本地 Vite 代理负责携带密钥 |
| Modly | `src/lib/pipeline.ts` | 提交图像转 3D 任务并轮询状态 |
| Hunyuan3D-2 | `src/lib/pipeline.ts` | 支持 `/send` + `/status` 或同步 `/generate` 两类接口 |
| Gemini | `src/lib/gemini.ts` | 根据文字/图片产生部分 `CupConfig` 的实验模块，当前主界面未调用 |

安全边界：`GEMINI_API_KEY` 的旧实验实现会通过 Vite 注入浏览器代码，不适合生产部署。生产环境应把所有需要保密的模型调用放在服务器端，仅向前端暴露受控接口。

Hunyuan3D-2 没有复制进本仓库；参见 [`backend/README.md`](backend/README.md) 的恢复方式。主流程不需要它。

## 目录结构

```text
ceramix-forge/
├─ src/
│  ├─ App.tsx                     # 主界面、编辑状态与导出入口
│  ├─ components/                 # Three.js 画布与杯体模型
│  ├─ lib/designGenerator.ts      # 本地语义规则、参数清洗、评分
│  ├─ lib/cadKernel.ts            # OpenJSCAD 几何与 STL 导出
│  ├─ lib/exporter.ts             # OBJ/GLB 导出
│  ├─ lib/imageAnalysis.ts        # 参考图主色提取
│  └─ lib/pipeline.ts             # 可选外部生成服务
├─ docs/GITHUB_SELECTION.md       # OpenJSCAD 选型记录
├─ reference/OpenJSCAD.org/       # 上游参考代码快照及其许可证
├─ backend/README.md              # 可选 Hunyuan3D 后端说明
├─ package.json
└─ vite.config.ts
```

`reference/OpenJSCAD.org` 是用于选型和研究的第三方上游代码快照，不是本项目原创代码；使用时应遵守其中自带的许可证。项目实际运行依赖 npm 中的 `@jscad/*` 软件包。

## 当前边界与下一步

- 候选方案只保存在当前 React 会话，刷新页面后不会持久化。
- 本地语义解析是关键词与规则系统，并非通用大语言模型。
- OBJ/GLB 来源于预览网格，STL 来源于 OpenJSCAD CSG；不同格式的细节可能略有差异。
- 生产部署前应增加服务器端 API、速率限制、错误监控和自动化测试。
- 前端生产包目前较大，可通过动态导入拆分 Three.js/OpenJSCAD 相关代码。
- 安装后建议运行 `npm audit`，评估依赖告警并逐项升级，避免盲目执行可能产生破坏性更新的自动修复。

## 公开与使用说明

本项目主体尚未附加开源许可证。公开可见不等于允许任意复制、修改或商用；第三方参考代码和依赖分别遵循其自身许可证。
