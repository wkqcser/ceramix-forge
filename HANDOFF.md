# 项目交接说明

## 最新方案

学长说“不依赖 Hunyuan”，这个判断是对的。现在项目已经换成更适合上线和比赛答辩的主路线：

```text
自然语言描述 -> 结构化设计语义 -> 浏览器端程序化 3D 生成 -> 可编辑参数 -> STL/OBJ/GLB 导出
```

也就是说，项目不再把“图生 3D 大模型能不能跑起来”作为成败关键，而是自己掌握 3D 生成逻辑。

## 现在怎么演示

1. 启动前端：

```powershell
cd E:\创新应用大赛项目
npm.cmd run dev
```

2. 打开：

```text
http://localhost:3000
```

3. 输入示例：

```text
杯盖带猫咪的两只耳朵，提手为猫咪尾巴，白色陶瓷，正面有猫脸
```

4. 现场重点展示：

- 左侧一句话生成方案。
- 中间实时 3D 模型。
- 左侧继续调尺寸、材质、纹样、把手、耳朵。
- 右侧展示创意识别、使用合理性、制造可行性评分。
- 顶部导出 STL/OBJ/GLB。

## 给学长的解释

可以直接说：

> 我们把方案改成了浏览器端可解释 3D 生成，不依赖 Hunyuan 或本地 GPU。这样可以快速上线，用户打开网页就能用。Hunyuan 那类图生 3D 后端作为补充探索，不作为主流程，否则显存、部署和等待时间都会拖慢比赛落地。

## 注意

- `.env.local` 里的 key 不要公开。
- `backend/Hunyuan3D-2` 是之前实验环境，保留但不作为主演示。
- 如果要打包给别人，核心是前端项目和 `npm.cmd run dev` / `npm.cmd run build`，不用要求别人配 GPU。

## 本次新增的 GitHub 开源改造

学长要求“在 GitHub 再找找合适的项目”，本次选中 OpenJSCAD 作为成熟 CAD kernel：

- GitHub 参考仓库已克隆到 `reference/OpenJSCAD.org`
- 项目依赖已加入 `@jscad/modeling` 和 `@jscad/stl-serializer`
- 新增 `src/lib/cadKernel.ts`
- 顶部 `CAD STL` 按钮导出的是 OpenJSCAD 生成的真实 CSG/STL

对外可以这样交接：这个版本不是纯 AI 贴图或纯 Three.js 玩具模型，而是“文本/参数生成产品结构，实时 Three.js 预览，OpenJSCAD 输出可制造 STL”的路线。
