# GitHub 开源方案筛选与落地说明

## 最终采用

采用 `jscad/OpenJSCAD.org` 作为 CAD/建模底座，仓库已克隆到：

```text
reference/OpenJSCAD.org
```

本项目没有直接复制第三方源码到业务代码里，而是使用它发布的 MIT npm 包：

```text
@jscad/modeling
@jscad/stl-serializer
```

落地代码在：

```text
src/lib/cadKernel.ts
```

现在 STL 导出走 OpenJSCAD 的 CSG 参数化模型，不再只是 Three.js 预览网格。这样更适合给学长解释为“基于成熟开源 CAD kernel 改造”，也更接近可制造/可切片的真实模型流程。

## 为什么选它

- 开源成熟：OpenJSCAD 是长期维护的浏览器/Node 参数化 CAD 项目。
- 许可友好：核心包是 MIT License，适合比赛项目二次开发。
- 运行现实：浏览器端即可生成，不要求本地 GPU，也不依赖 Hunyuan。
- 输出明确：可以生成二进制 STL，后续可以进 Cura、Bambu Studio、PrusaSlicer 等切片软件。

## 看过但暂不直接搬的项目

- CADAM/text-to-CAD 类项目：方向好，但通常依赖大模型、Supabase 或特定后端，比赛短期上线风险更高。
- Chili3D 类完整浏览器 CAD：工程很强，但体量大，整包改造时间不可控。
- Hunyuan3D/TripoSR/SF3D：适合图像到 3D 探索，但本机 8GB 显存和上线部署压力太大，不适合作为主流程。

## 当前路线

```text
自然语言描述
-> 本地结构语义解析
-> 可编辑产品参数
-> Three.js 实时预览
-> OpenJSCAD CSG 生成真实 STL
-> OBJ/GLB 继续用于网页展示和汇报
```

给学长看的重点不是“贴图像”，而是：用户描述会变成有尺寸、壁厚、杯盖、耳朵、把手、纹理的参数化结构，并且可导出 CAD kernel 生成的 STL。
