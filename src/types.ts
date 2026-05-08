/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Shot {
  id: string;
  type: "shot";
  sceneId?: string;
  order: number;
  shotNumber: string;
  duration: number; // in seconds
  visualUrl?: string;
  visualUrls?: string[];
  content: string;
  aiPrompt: string;
  dialogue: string;
  musicSfx: string;
  shotType: string; // 景别
  cameraAngle: string; // 摄影机角度
  movement: string; // 运镜
  focalLength: string; // 镜头焦段
  notes: string;
}

export interface Scene {
  id: string;
  type: "scene";
  order: number;
  number: string;
  name: string;
  isCollapsed: boolean;
  timeOfDay: string; // 白天
  intExt: string; // 内存
  location: string;
  actors: string;
  costume: string;
  makeup: string;
  props: string;
}

export type StoryboardItem = Shot | Scene;

export interface ColumnVisibility {
  sort: boolean;
  shotNumber: boolean;
  duration: boolean;
  visual: boolean;
  content: boolean;
  aiPrompt: boolean;
  dialogue: boolean;
  musicSfx: boolean;
  shotType: boolean;
  cameraAngle: boolean;
  movement: boolean;
  focalLength: boolean;
  notes: boolean;
}
