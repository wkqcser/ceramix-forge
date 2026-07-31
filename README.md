# Ceramix Forge

面向创新应用大赛的 AI 语义驱动 3D 器物设计系统。

当前主路线已经调整为：

```text
自然语言需求 -> 结构化设计语义 -> 浏览器端参数化 3D/CAD 生成 -> 实时编辑 -> STL/OBJ/GLB 导出
```

这个版本不把 Hunyuan3D、Modly 这类重型图生 3D 后端作为主流程，因此上线更稳、演示更快、评审更容易理解。Hunyuan3D 可以作为可选探索，但比赛主演示应该走浏览器端实时生成路线。

## 项目亮点

- 秒级生成：输入一句设计描述，立即得到可编辑 3D 模型。
- 可控设计：杯身、把手、杯盖、耳朵、纹样、材质、尺寸都能继续手动调整。
- 可制造导出：支持 STL、OBJ、GLB，适合后续 3D 打印、建模软件或网页展示。
- 可解释评分：右侧自动生成创意识别、使用合理性、制造可行性评分和说明。
- 易上线：主流程只依赖前端，不要求用户有 GPU，也不要求服务器跑大模型。

## 本地运行

```powershell
cd E:\创新应用大赛项目
npm.cmd install
npm.cmd run dev
```

打开：

```text
http://localhost:3000
```

## 推荐演示话术

可以这样介绍：

> 这个项目不是简单接一个生成模型，而是把用户自然语言拆成可解释、可编辑、可制造的 3D 设计参数。它可以秒级生成杯具和小型器物模型，并导出 STL/OBJ/GLB。相比依赖重型图生 3D 后端，这套方案更适合真实上线和用户规模化使用。

推荐输入：

```text
杯盖带猫咪的两只耳朵，提手为猫咪尾巴，白色陶瓷，正面有猫脸
```

## 验证

```powershell
npm.cmd run lint
npm.cmd run build
```

当前已通过上述验证。

## GitHub 开源底座

按照“在 GitHub 找成熟项目拿来改”的要求，当前版本已经接入 OpenJSCAD：

- 参考源码：`reference/OpenJSCAD.org`
- 实际依赖：`@jscad/modeling`、`@jscad/stl-serializer`
- 落地代码：`src/lib/cadKernel.ts`

页面上的 `CAD STL` 导出现在由 OpenJSCAD CSG kernel 生成，不再只是 Three.js 预览网格导出。详细筛选说明见 `docs/GITHUB_SELECTION.md`。

## 可选后端资料

`backend/Hunyuan3D-2` 目录里保留了 Hunyuan3D-2 的本机实验环境，但它不再是主流程。8GB 显存只能较稳地生成形状 GLB，贴图链路大约需要 16GB 显存，比赛上线不建议依赖它。
