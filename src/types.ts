export type CupMaterial = 'ceramic' | 'glass' | 'metal' | 'matte_plastic';
export type CupBodyStyle = 'tapered' | 'straight' | 'rounded' | 'hourglass' | 'bowl' | 'vase';
export type CupRimStyle = 'plain' | 'rolled' | 'flared';
export type CupFootStyle = 'flat' | 'raised' | 'saucer';
export type CupHandleStyle = 'side' | 'tail' | 'heart' | 'ribbon';
export type CupLidStyle = 'flat' | 'domed';
export type CupEarStyle = 'none' | 'cat' | 'rabbit' | 'bear';
export type CupKnobStyle = 'none' | 'round' | 'gem';
export type SurfacePattern = 'plain' | 'speckled' | 'banded' | 'vertical_ridges' | 'front_motif';
export type FrontMotif = 'none' | 'cat_face' | 'heart' | 'moon' | 'leaf';

export interface CupConfig {
  height: number;
  topRadius: number;
  bottomRadius: number;
  thickness: number;
  material: CupMaterial;
  color: string;
  accentColor: string;
  pattern: SurfacePattern;
  motif: FrontMotif;
  hasHandle: boolean;
  bodyStyle: CupBodyStyle;
  rimStyle: CupRimStyle;
  footStyle: CupFootStyle;
  handleStyle: CupHandleStyle;
  hasLid: boolean;
  lidStyle: CupLidStyle;
  hasCatEars: boolean;
  earStyle: CupEarStyle;
  hasStraw: boolean;
  knobStyle: CupKnobStyle;
}

export interface DesignScore {
  label: string;
  value: number;
}

export interface DesignBrief {
  title: string;
  summary: string;
  tags: string[];
  scores: DesignScore[];
  manufacturingNotes: string[];
  riskNotes: string[];
}

export interface GeneratedDesign {
  config: CupConfig;
  brief: DesignBrief;
}

export type ExportFormat = 'stl' | 'obj' | 'gltf';
