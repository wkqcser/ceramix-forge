import { CupConfig } from '../types';

const siliconFlowApiBase = process.env.SILICONFLOW_API_BASE || '/api/siliconflow';
const siliconFlowImageModel = process.env.SILICONFLOW_IMAGE_MODEL || 'Tongyi-MAI/Z-Image-Turbo';

export interface ReferenceImageResult {
  dataUrl: string;
  base64: string;
  mimeType: string;
  prompt: string;
}

export interface ModlyJobStatus {
  job_id: string;
  status: 'pending' | 'running' | 'done' | 'error' | 'cancelled';
  progress: number;
  step?: string;
  output_url?: string;
  error?: string;
}

export interface ImageToModelOptions {
  baseUrl: string;
  modelId: string;
  image: ReferenceImageResult;
  remesh?: 'quad' | 'triangle' | 'none';
  enableTexture?: boolean;
  textureResolution?: number;
  onProgress?: (status: ModlyJobStatus) => void;
}

export interface Hunyuan3DOptions {
  baseUrl: string;
  image: ReferenceImageResult;
  texture?: boolean;
  octreeResolution?: number;
  numInferenceSteps?: number;
  guidanceScale?: number;
  onProgress?: (message: string) => void;
}

interface HunyuanStatusPayload {
  status?: string;
  model_base64?: string;
  error?: string;
  message?: string;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const normalizeBaseUrl = (baseUrl: string) => baseUrl.trim().replace(/\/+$/, '');

const dataUrlToBlob = async (dataUrl: string) => {
  const response = await fetch(dataUrl);
  return response.blob();
};

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error || new Error('Unable to read image blob.'));
    reader.readAsDataURL(blob);
  });

const fetchImageAsDataUrl = async (imageUrl: string) => {
  let response: Response | null = null;

  try {
    response = await fetch(imageUrl);
  } catch {
    response = null;
  }

  if (!response?.ok) {
    response = await fetch(`/api/image-proxy?url=${encodeURIComponent(imageUrl)}`);
  }

  if (!response.ok) {
    throw new Error(`Unable to download generated image: ${response.status}`);
  }

  return blobToDataUrl(await response.blob());
};

const toAbsoluteUrl = (baseUrl: string, url: string) => {
  if (/^https?:\/\//i.test(url)) return url;
  return `${normalizeBaseUrl(baseUrl)}${url.startsWith('/') ? url : `/${url}`}`;
};

const base64ToObjectUrl = (base64: string) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
};

export const buildReferenceImagePrompt = (userPrompt: string) => {
  const request = userPrompt.trim() || 'a clean ceramic cup design';
  const normalized = request.toLowerCase();
  const shapeDirectives: string[] = [];

  if (/(猫尾|猫咪尾巴|尾巴|cat tail|tail)/i.test(normalized)) {
    shapeDirectives.push(
      'The handle must clearly be a curled cat tail, replacing the normal cup handle.',
      'Make the tail thick at the attachment point, S-curved upward, with a rounded raised tail tip.',
      'Do not draw a regular C-shaped cup handle.'
    );
  }

  if (/(猫耳|猫咪耳朵|猫耳朵|cat ear|cat ears)/i.test(normalized)) {
    shapeDirectives.push('Add two obvious triangular cat ears on the cup lid.');
  }

  if (/(兔耳|兔子耳朵|长耳朵|rabbit ear|bunny ear)/i.test(normalized)) {
    shapeDirectives.push('Add two long rabbit ears on the cup lid.');
  }

  return [
    `Create a clean product reference image for image-to-3D reconstruction: ${request}.`,
    ...shapeDirectives,
    'Single object only, centered, full object visible, no cropped parts.',
    'Plain white background, front three-quarter view, soft studio lighting.',
    'Clear silhouette, readable structural details, no text, no watermark, no extra props.',
  ].join(' ');
};

export const generateReferenceImage = async (userPrompt: string): Promise<ReferenceImageResult> => {
  const prompt = buildReferenceImagePrompt(userPrompt);
  const response = await fetch(`${siliconFlowApiBase}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: siliconFlowImageModel,
      prompt,
      image_size: '1024x1024',
      batch_size: 1,
      num_inference_steps: 4,
      guidance_scale: 7.5,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`SiliconFlow text-to-image request failed: ${response.status} ${errorText}`);
  }

  const payload = await response.json() as {
    images?: Array<{ url?: string; b64_json?: string }>;
    seed?: number;
  };
  const image = payload.images?.[0];

  if (image?.b64_json) {
    return {
      dataUrl: `data:image/png;base64,${image.b64_json}`,
      base64: image.b64_json,
      mimeType: 'image/png',
      prompt,
    };
  }

  if (!image?.url) {
    throw new Error('SiliconFlow did not return an image URL.');
  }

  const dataUrl = await fetchImageAsDataUrl(image.url);
  const [meta, base64] = dataUrl.split(',');
  const mimeType = meta.split(':')[1]?.split(';')[0] || 'image/png';

  return {
    dataUrl,
    base64,
    mimeType,
    prompt,
  };
};

export const renderLocalReferenceImage = (config: CupConfig, userPrompt: string): ReferenceImageResult => {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is not available for local reference rendering.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const centerX = canvas.width / 2;
  const baseY = 760;
  const bodyHeight = 430;
  const topWidth = config.topRadius * 7.2;
  const bottomWidth = config.bottomRadius * 7.2;
  const topY = baseY - bodyHeight;
  const bodyColor = config.color || '#ffffff';

  ctx.lineWidth = 14;
  ctx.strokeStyle = '#151515';
  ctx.fillStyle = bodyColor;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  if (config.bodyStyle === 'rounded') {
    ctx.moveTo(centerX - topWidth / 2, topY + 30);
    ctx.bezierCurveTo(centerX - topWidth * 0.72, topY + 150, centerX - bottomWidth * 0.68, baseY - 150, centerX - bottomWidth / 2, baseY);
    ctx.lineTo(centerX + bottomWidth / 2, baseY);
    ctx.bezierCurveTo(centerX + bottomWidth * 0.68, baseY - 150, centerX + topWidth * 0.72, topY + 150, centerX + topWidth / 2, topY + 30);
  } else if (config.bodyStyle === 'bowl') {
    ctx.moveTo(centerX - topWidth / 2, topY + 80);
    ctx.bezierCurveTo(centerX - topWidth * 0.42, topY + 310, centerX - bottomWidth * 0.34, baseY - 20, centerX - bottomWidth / 2, baseY);
    ctx.lineTo(centerX + bottomWidth / 2, baseY);
    ctx.bezierCurveTo(centerX + bottomWidth * 0.34, baseY - 20, centerX + topWidth * 0.42, topY + 310, centerX + topWidth / 2, topY + 80);
  } else {
    ctx.moveTo(centerX - topWidth / 2, topY);
    ctx.lineTo(centerX - bottomWidth / 2, baseY);
    ctx.lineTo(centerX + bottomWidth / 2, baseY);
    ctx.lineTo(centerX + topWidth / 2, topY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (config.hasLid) {
    const lidY = topY - 42;
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    if (config.lidStyle === 'domed') {
      ctx.ellipse(centerX, lidY + 40, topWidth / 2.05, 62, 0, Math.PI, 0);
      ctx.lineTo(centerX - topWidth / 2.05, lidY + 44);
    } else {
      ctx.roundRect(centerX - topWidth / 2.06, lidY, topWidth / 1.03, 78, 30);
    }
    ctx.fill();
    ctx.stroke();

    if (config.knobStyle === 'round') {
      ctx.beginPath();
      ctx.arc(centerX, lidY - 22, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (config.earStyle === 'cat') {
      ctx.beginPath();
      ctx.moveTo(centerX - topWidth * 0.27, lidY + 5);
      ctx.lineTo(centerX - topWidth * 0.14, lidY - 120);
      ctx.lineTo(centerX - topWidth * 0.02, lidY + 10);
      ctx.moveTo(centerX + topWidth * 0.27, lidY + 5);
      ctx.lineTo(centerX + topWidth * 0.14, lidY - 120);
      ctx.lineTo(centerX + topWidth * 0.02, lidY + 10);
      ctx.fill();
      ctx.stroke();
    }

    if (config.earStyle === 'rabbit') {
      ctx.beginPath();
      ctx.ellipse(centerX - topWidth * 0.16, lidY - 88, 44, 128, -0.2, 0, Math.PI * 2);
      ctx.ellipse(centerX + topWidth * 0.16, lidY - 88, 44, 128, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (config.earStyle === 'bear') {
      ctx.beginPath();
      ctx.arc(centerX - topWidth * 0.22, lidY - 22, 58, 0, Math.PI * 2);
      ctx.arc(centerX + topWidth * 0.22, lidY - 22, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (config.hasStraw) {
      ctx.strokeStyle = '#151515';
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(centerX + topWidth * 0.2, lidY + 15);
      ctx.lineTo(centerX + topWidth * 0.2, lidY - 180);
      ctx.lineTo(centerX + topWidth * 0.34, lidY - 230);
      ctx.stroke();
    }
  }

  if (config.hasHandle) {
    const handleX = centerX + Math.max(topWidth, bottomWidth) / 2;
    ctx.strokeStyle = '#151515';
    ctx.lineWidth = 32;
    ctx.beginPath();
    if (config.handleStyle === 'tail') {
      ctx.moveTo(handleX - 4, baseY - 92);
      ctx.bezierCurveTo(handleX + 115, baseY - 115, handleX + 185, topY + 270, handleX + 128, topY + 170);
      ctx.bezierCurveTo(handleX + 86, topY + 95, handleX + 208, topY + 74, handleX + 224, topY + 148);
    } else if (config.handleStyle === 'heart') {
      ctx.moveTo(handleX - 10, topY + 115);
      ctx.bezierCurveTo(handleX + 90, topY - 20, handleX + 200, topY + 130, handleX + 78, topY + 250);
      ctx.bezierCurveTo(handleX - 25, topY + 130, handleX + 65, topY - 20, handleX + 150, topY + 115);
    } else {
      ctx.moveTo(handleX - 8, topY + 105);
      ctx.bezierCurveTo(handleX + 155, topY + 110, handleX + 155, baseY - 110, handleX - 8, baseY - 105);
    }
    ctx.stroke();

    if (config.handleStyle === 'tail') {
      ctx.fillStyle = '#151515';
      ctx.beginPath();
      ctx.arc(handleX + 224, topY + 148, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const dataUrl = canvas.toDataURL('image/png');
  return {
    dataUrl,
    base64: dataUrl.split(',')[1],
    mimeType: 'image/png',
    prompt: buildReferenceImagePrompt(userPrompt),
  };
};

export const generateModelFromReferenceImage = async ({
  baseUrl,
  modelId,
  image,
  remesh = 'quad',
  enableTexture = true,
  textureResolution = 1024,
  onProgress,
}: ImageToModelOptions): Promise<string> => {
  const apiBaseUrl = normalizeBaseUrl(baseUrl);
  if (!apiBaseUrl) {
    throw new Error('Modly API URL is empty.');
  }

  const imageBlob = await dataUrlToBlob(image.dataUrl);
  const body = new FormData();
  body.append('image', imageBlob, `reference.${image.mimeType.includes('jpeg') ? 'jpg' : 'png'}`);
  body.append('model_id', modelId);
  body.append('collection', 'Ceramix');
  body.append('remesh', remesh);
  body.append('enable_texture', String(enableTexture));
  body.append('texture_resolution', String(textureResolution));
  body.append('params', JSON.stringify({}));

  let startResponse: Response;
  try {
    startResponse = await fetch(`${apiBaseUrl}/generate/from-image`, {
      method: 'POST',
      body,
    });
  } catch {
    throw new Error(`无法连接 Modly 图像转 3D 服务：${apiBaseUrl}。请先启动 Modly 后端，或把 Modly API 地址改成真实地址。`);
  }

  if (!startResponse.ok) {
    throw new Error(`Modly image-to-3D request failed: ${startResponse.status}`);
  }

  const { job_id: jobId } = await startResponse.json() as { job_id?: string };
  if (!jobId) {
    throw new Error('Modly did not return a job_id.');
  }

  while (true) {
    await sleep(1500);
    let statusResponse: Response;
    try {
      statusResponse = await fetch(`${apiBaseUrl}/generate/status/${jobId}`);
    } catch {
      throw new Error(`无法读取 Modly 任务状态：${apiBaseUrl}。请确认 Modly 后端仍在运行。`);
    }

    if (!statusResponse.ok) {
      throw new Error(`Modly status request failed: ${statusResponse.status}`);
    }

    const status = await statusResponse.json() as ModlyJobStatus;
    onProgress?.(status);

    if (status.status === 'done') {
      if (!status.output_url) {
        throw new Error('Modly finished but did not return output_url.');
      }
      return toAbsoluteUrl(apiBaseUrl, status.output_url);
    }

    if (status.status === 'error') {
      throw new Error(status.error || 'Modly image-to-3D failed.');
    }

    if (status.status === 'cancelled') {
      throw new Error('Modly image-to-3D was cancelled.');
    }
  }
};

export const generateModelWithHunyuan3D = async ({
  baseUrl,
  image,
  texture = false,
  octreeResolution = 128,
  numInferenceSteps = 5,
  guidanceScale = 5,
  onProgress,
}: Hunyuan3DOptions): Promise<string> => {
  const apiBaseUrl = normalizeBaseUrl(baseUrl);
  if (!apiBaseUrl) {
    throw new Error('Hunyuan3D API URL is empty.');
  }

  const payload = {
    image: image.base64,
    texture,
    type: 'glb',
    octree_resolution: octreeResolution,
    num_inference_steps: numInferenceSteps,
    guidance_scale: guidanceScale,
  };

  try {
    const sendResponse = await fetch(`${apiBaseUrl}/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (sendResponse.ok) {
      const { uid } = await sendResponse.json() as { uid?: string };
      if (!uid) {
        throw new Error('Hunyuan3D /send did not return uid.');
      }

      onProgress?.(`Hunyuan3D 已提交任务：${uid}`);

      for (let attempt = 0; attempt < 240; attempt += 1) {
        await sleep(2000);
        const statusResponse = await fetch(`${apiBaseUrl}/status/${uid}`);

        if (!statusResponse.ok) {
          throw new Error(`Hunyuan3D status request failed: ${statusResponse.status}`);
        }

        const status = await statusResponse.json() as HunyuanStatusPayload;
        const state = status.status || 'processing';
        onProgress?.(`Hunyuan3D ${state}...`);

        if (state === 'failed' || state === 'error') {
          throw new Error(status.error || status.message || 'Hunyuan3D image-to-3D failed.');
        }

        if (state === 'completed' && status.model_base64) {
          return base64ToObjectUrl(status.model_base64);
        }
      }

      throw new Error('Hunyuan3D generation timed out.');
    }

    if (sendResponse.status !== 404 && sendResponse.status !== 405) {
      const errorText = await sendResponse.text();
      throw new Error(`Hunyuan3D /send request failed: ${sendResponse.status} ${errorText}`);
    }
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Failed to fetch')) {
      throw error;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(`无法连接 Hunyuan3D 图像转 3D 服务：${apiBaseUrl}。请先启动 Hunyuan3D-2 的 api_server.py，或把 API 地址改成真实地址。`);
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Hunyuan3D image-to-3D request failed: ${response.status} ${errorText}`);
  }

  const blob = await response.blob();
  if (!blob.size) {
    throw new Error('Hunyuan3D returned an empty model file.');
  }

  return URL.createObjectURL(blob);
};
