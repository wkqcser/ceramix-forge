import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Gauge,
  ImagePlus,
  PackageCheck,
  Palette,
  RefreshCcw,
  Rocket,
  Ruler,
  Save,
  SlidersHorizontal,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CupCanvas } from './components/CupCanvas';
import {
  CupBodyStyle,
  CupConfig,
  CupEarStyle,
  CupFootStyle,
  CupHandleStyle,
  CupKnobStyle,
  CupLidStyle,
  CupMaterial,
  CupRimStyle,
  DesignBrief,
  ExportFormat,
  FrontMotif,
  SurfacePattern,
} from './types';
import { analyzeImageDataUrl } from './lib/imageAnalysis';
import { baseCupConfig, buildDesignBrief, generateDesign, sanitizeCupConfig } from './lib/designGenerator';
import { downloadCadStl, getCadKernelSummary } from './lib/cadKernel';

interface CupCanvasHandle {
  exportCurrentModel: (format: ExportFormat) => void;
}

interface SavedDesign {
  id: number;
  prompt: string;
  config: CupConfig;
  brief: DesignBrief;
}

const presets = [
  '杯盖带猫咪的两只耳朵，提手为猫咪尾巴，白色陶瓷，正面有猫脸',
  '适合露营的金属随行杯，细长杯身，磨砂质感，青绿色腰线',
  '粉色礼品马克杯，爱心把手，杯身有月亮装饰，圆润可爱',
  '茶杯套装，宽口矮杯，带托盘，绿叶纹样，陶瓷材质',
  '透明玻璃花瓶，小口收腰，竖纹肌理，适合插一支花',
];

const materialOptions: Array<{ value: CupMaterial; label: string }> = [
  { value: 'ceramic', label: '陶瓷' },
  { value: 'matte_plastic', label: '磨砂塑料' },
  { value: 'glass', label: '玻璃' },
  { value: 'metal', label: '金属' },
];

const bodyOptions: Array<{ value: CupBodyStyle; label: string }> = [
  { value: 'rounded', label: '圆润' },
  { value: 'tapered', label: '上宽下窄' },
  { value: 'straight', label: '直筒' },
  { value: 'hourglass', label: '收腰' },
  { value: 'bowl', label: '碗形' },
  { value: 'vase', label: '花瓶' },
];

const handleOptions: Array<{ value: CupHandleStyle; label: string }> = [
  { value: 'side', label: '经典把手' },
  { value: 'tail', label: '尾巴把手' },
  { value: 'heart', label: '爱心把手' },
  { value: 'ribbon', label: '丝带把手' },
];

const earOptions: Array<{ value: CupEarStyle; label: string }> = [
  { value: 'none', label: '无耳朵' },
  { value: 'cat', label: '猫耳' },
  { value: 'rabbit', label: '兔耳' },
  { value: 'bear', label: '熊耳' },
];

const patternOptions: Array<{ value: SurfacePattern; label: string }> = [
  { value: 'plain', label: '纯色' },
  { value: 'speckled', label: '斑点釉' },
  { value: 'banded', label: '腰线' },
  { value: 'vertical_ridges', label: '竖向肌理' },
  { value: 'front_motif', label: '正面图案' },
];

const motifOptions: Array<{ value: FrontMotif; label: string }> = [
  { value: 'none', label: '无图案' },
  { value: 'cat_face', label: '猫脸' },
  { value: 'heart', label: '爱心' },
  { value: 'moon', label: '月亮' },
  { value: 'leaf', label: '叶子' },
];

const compactButton = 'inline-flex items-center justify-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-teal-500 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50';

const SelectField = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) => (
  <label className="flex flex-col gap-1.5 text-xs text-neutral-500">
    {label}
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      className="h-9 rounded-md border border-neutral-200 bg-white px-2 text-sm text-neutral-800 outline-none focus:border-teal-500"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

const SliderField = ({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) => (
  <label className="flex flex-col gap-1.5 text-xs text-neutral-500">
    <span className="flex items-center justify-between">
      <span>{label}</span>
      <span className="font-mono text-neutral-700">{value}</span>
    </span>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="w-full accent-teal-600"
    />
  </label>
);

export default function App() {
  const initial = useMemo(() => generateDesign(presets[0]), []);
  const cadKernel = useMemo(() => getCadKernelSummary(), []);
  const [prompt, setPrompt] = useState(presets[0]);
  const [config, setConfig] = useState<CupConfig>(initial.config);
  const [brief, setBrief] = useState<DesignBrief>(initial.brief);
  const [status, setStatus] = useState('浏览器端参数化生成已就绪，不依赖 Hunyuan 或本地 GPU。');
  const [history, setHistory] = useState<SavedDesign[]>([]);
  const [referenceColor, setReferenceColor] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const canvasRef = useRef<CupCanvasHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateConfig = (patch: Partial<CupConfig>) => {
    const next = sanitizeCupConfig({ ...config, ...patch });
    setConfig(next);
    setBrief(buildDesignBrief(prompt, next));
  };

  const handleGenerate = () => {
    setIsGenerating(true);
    window.setTimeout(() => {
      const result = generateDesign(prompt, { dominantColor: referenceColor });
      setConfig(result.config);
      setBrief(result.brief);
      setStatus('已把自然语言转换为可编辑 3D 结构，可继续微调或直接导出。');
      setIsGenerating(false);
    }, 180);
  };

  const handleReferenceUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (readerEvent) => {
      const dataUrl = readerEvent.target?.result as string;
      try {
        const color = await analyzeImageDataUrl(dataUrl);
        setReferenceColor(color);
        updateConfig({ color });
        setStatus('已从参考图提取主色，并应用到当前 3D 方案。');
      } catch {
        setStatus('参考图已读取，但未能提取稳定主色。');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    setHistory((items) => [
      {
        id: Date.now(),
        prompt,
        config,
        brief,
      },
      ...items.slice(0, 5),
    ]);
    setStatus('已保存一个候选方案，可用于现场对比展示。');
  };

  const loadPreset = (text: string) => {
    const result = generateDesign(text, { dominantColor: referenceColor });
    setPrompt(text);
    setConfig(result.config);
    setBrief(result.brief);
    setStatus('已载入示例方案，右侧评分和模型同步更新。');
  };

  const resetDesign = () => {
    const result = generateDesign('');
    setPrompt('');
    setConfig(result.config);
    setBrief(result.brief);
    setReferenceColor(null);
    setStatus('已重置为基础可制造杯具模型。');
  };

  const exportModel = (format: ExportFormat) => {
    if (format === 'stl') {
      downloadCadStl(config);
      setStatus('OpenJSCAD CAD kernel 已导出真实 CSG 二进制 STL，可进入切片软件或 3D 打印流程。');
      return;
    }

    canvasRef.current?.exportCurrentModel(format);
    setStatus(`正在导出 ${format.toUpperCase() === 'GLTF' ? 'GLB' : format.toUpperCase()} 模型文件。`);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f6f6f1] text-neutral-900">
      <aside className="flex h-full w-[360px] shrink-0 flex-col border-r border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-md bg-teal-600 text-white">
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Ceramix Forge</h1>
              <p className="text-xs text-neutral-500">AI 语义驱动的可制造 3D 器物设计</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Sparkles className="h-4 w-4 text-teal-600" />
              设计输入
            </div>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={5}
              className="w-full resize-none rounded-md border border-neutral-200 bg-[#fbfbf8] p-3 text-sm leading-6 outline-none focus:border-teal-500"
              placeholder="描述你想要的杯子或器物，例如：杯盖带猫耳，提手像猫咪尾巴，正面有猫脸"
            />
            <div className="grid grid-cols-2 gap-2">
              <button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="inline-flex items-center justify-center gap-2 rounded-md bg-teal-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50">
                <Wand2 className="h-4 w-4" />
                {isGenerating ? '生成中' : '生成方案'}
              </button>
              <button onClick={resetDesign} className={compactButton}>
                <RefreshCcw className="h-4 w-4" />
                重置
              </button>
            </div>
            <div className="flex gap-2">
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleReferenceUpload} />
              <button onClick={() => fileInputRef.current?.click()} className={compactButton}>
                <ImagePlus className="h-4 w-4" />
                参考图取色
              </button>
              <button onClick={handleSave} className={compactButton}>
                <Save className="h-4 w-4" />
                保存候选
              </button>
              {referenceColor && (
                <span className="h-9 w-9 rounded-md border border-neutral-200" style={{ backgroundColor: referenceColor }} title="参考图主色" />
              )}
            </div>
          </section>

          <section className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Ruler className="h-4 w-4 text-[#d06f3f]" />
              结构参数
            </div>
            <SliderField label="高度 mm" value={config.height} min={54} max={190} onChange={(value) => updateConfig({ height: value })} />
            <SliderField label="上口半径 mm" value={config.topRadius} min={20} max={76} onChange={(value) => updateConfig({ topRadius: value })} />
            <SliderField label="底部半径 mm" value={config.bottomRadius} min={18} max={74} onChange={(value) => updateConfig({ bottomRadius: value })} />
            <SliderField label="壁厚 mm" value={config.thickness} min={2} max={8} onChange={(value) => updateConfig({ thickness: value })} />
          </section>

          <section className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <SlidersHorizontal className="h-4 w-4 text-teal-600" />
              造型控制
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="杯身" value={config.bodyStyle} options={bodyOptions} onChange={(value) => updateConfig({ bodyStyle: value })} />
              <SelectField label="把手" value={config.handleStyle} options={handleOptions} onChange={(value) => updateConfig({ handleStyle: value, hasHandle: true })} />
              <SelectField label="耳朵" value={config.earStyle} options={earOptions} onChange={(value) => updateConfig({ earStyle: value, hasLid: value !== 'none', hasCatEars: value === 'cat' })} />
              <SelectField label="脚座" value={config.footStyle} options={[{ value: 'flat', label: '平底' }, { value: 'raised', label: '圈足' }, { value: 'saucer', label: '托盘' } satisfies { value: CupFootStyle; label: string }]} onChange={(value) => updateConfig({ footStyle: value })} />
              <SelectField label="杯口" value={config.rimStyle} options={[{ value: 'plain', label: '简洁' }, { value: 'rolled', label: '圆润卷边' }, { value: 'flared', label: '外扩' } satisfies { value: CupRimStyle; label: string }]} onChange={(value) => updateConfig({ rimStyle: value })} />
              <SelectField label="盖子" value={config.lidStyle} options={[{ value: 'flat', label: '平盖' }, { value: 'domed', label: '圆顶' } satisfies { value: CupLidStyle; label: string }]} onChange={(value) => updateConfig({ lidStyle: value, hasLid: true })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm">
                <input type="checkbox" checked={config.hasLid} onChange={(event) => updateConfig({ hasLid: event.target.checked, earStyle: event.target.checked ? config.earStyle : 'none' })} className="accent-teal-600" />
                生成杯盖
              </label>
              <label className="flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm">
                <input type="checkbox" checked={config.hasStraw} onChange={(event) => updateConfig({ hasStraw: event.target.checked, hasLid: event.target.checked || config.hasLid })} className="accent-teal-600" />
                加吸管
              </label>
            </div>
            <SelectField label="盖顶装饰" value={config.knobStyle} options={[{ value: 'none', label: '无' }, { value: 'round', label: '圆钮' }, { value: 'gem', label: '宝石' } satisfies { value: CupKnobStyle; label: string }]} onChange={(value) => updateConfig({ knobStyle: value, hasLid: value !== 'none' || config.hasLid })} />
          </section>

          <section className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Palette className="h-4 w-4 text-[#d06f3f]" />
              材质与纹样
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="材质" value={config.material} options={materialOptions} onChange={(value) => updateConfig({ material: value })} />
              <SelectField label="纹样" value={config.pattern} options={patternOptions} onChange={(value) => updateConfig({ pattern: value })} />
              <SelectField label="正面图案" value={config.motif} options={motifOptions} onChange={(value) => updateConfig({ motif: value, pattern: value === 'none' ? config.pattern : 'front_motif' })} />
              <label className="flex flex-col gap-1.5 text-xs text-neutral-500">
                主色
                <input type="color" value={config.color} onChange={(event) => updateConfig({ color: event.target.value })} className="h-9 w-full rounded-md border border-neutral-200 bg-white p-1" />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-neutral-500">
                点缀色
                <input type="color" value={config.accentColor} onChange={(event) => updateConfig({ accentColor: event.target.value })} className="h-9 w-full rounded-md border border-neutral-200 bg-white p-1" />
              </label>
            </div>
          </section>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">OpenJSCAD CAD Generator</p>
            <h2 className="mt-1 text-xl font-bold">可上线、可编辑、可导出的 3D 造型系统</h2>
            <p className="mt-1 text-xs text-neutral-500">{cadKernel.kernel} · {cadKernel.export}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => exportModel('stl')} className={compactButton}><Download className="h-4 w-4" />CAD STL</button>
            <button onClick={() => exportModel('obj')} className={compactButton}><Download className="h-4 w-4" />OBJ</button>
            <button onClick={() => exportModel('gltf')} className={compactButton}><Download className="h-4 w-4" />GLB</button>
          </div>
        </div>

        <div className="min-h-0 flex-1 p-5">
          <div className="h-full overflow-hidden rounded-md border border-neutral-200 bg-white shadow-sm">
            <CupCanvas config={config} ref={canvasRef} />
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-white px-6 py-3 text-sm text-neutral-600">
          {status}
        </div>
      </main>

      <aside className="flex h-full w-[360px] shrink-0 flex-col border-l border-neutral-200 bg-[#fbfbf8]">
        <div className="border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Gauge className="h-4 w-4 text-teal-600" />
            评审视角
          </div>
          <h3 className="mt-3 text-lg font-bold">{brief.title}</h3>
          <p className="mt-2 text-sm leading-6 text-neutral-600">{brief.summary}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <section className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {brief.tags.map((tag) => (
                <span key={tag} className="rounded-md border border-teal-100 bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-800">
                  {tag}
                </span>
              ))}
            </div>
            <div className="space-y-3">
              {brief.scores.map((score) => (
                <div key={score.label}>
                  <div className="mb-1 flex items-center justify-between text-xs text-neutral-500">
                    <span>{score.label}</span>
                    <span className="font-mono text-neutral-800">{score.value}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
                    <div className="h-full rounded-full bg-teal-600" style={{ width: `${score.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <PackageCheck className="h-4 w-4 text-[#d06f3f]" />
              制造说明
            </div>
            <ul className="space-y-2 text-sm leading-6 text-neutral-700">
              {brief.manufacturingNotes.map((note) => (
                <li key={note} className="rounded-md border border-neutral-200 bg-white px-3 py-2">{note}</li>
              ))}
            </ul>
            {brief.riskNotes.length > 0 && (
              <ul className="space-y-2 text-sm leading-6 text-amber-800">
                {brief.riskNotes.map((note) => (
                  <li key={note} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2">{note}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Rocket className="h-4 w-4 text-teal-600" />
              上线优势
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-neutral-700">
              <div className="rounded-md border border-neutral-200 bg-white p-3">无需 GPU 后端</div>
              <div className="rounded-md border border-neutral-200 bg-white p-3">秒级生成模型</div>
              <div className="rounded-md border border-neutral-200 bg-white p-3">可解释参数</div>
              <div className="rounded-md border border-neutral-200 bg-white p-3">可导出制造文件</div>
            </div>
          </section>

          <section className="mt-6 space-y-3">
            <div className="text-sm font-bold">示例方案</div>
            <div className="space-y-2">
              {presets.map((item) => (
                <button key={item} onClick={() => loadPreset(item)} className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-left text-xs leading-5 text-neutral-700 transition hover:border-teal-500 hover:text-teal-800">
                  {item}
                </button>
              ))}
            </div>
          </section>

          {history.length > 0 && (
            <section className="mt-6 space-y-3">
              <div className="text-sm font-bold">候选记录</div>
              <div className="space-y-2">
                {history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setPrompt(item.prompt);
                      setConfig(item.config);
                      setBrief(item.brief);
                      setStatus('已切换到保存的候选方案。');
                    }}
                    className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-left text-xs leading-5 text-neutral-700 transition hover:border-teal-500"
                  >
                    {item.brief.title}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
