/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { Shot } from "@/src/types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface StoryboardItemResult {
  type: "shot" | "scene";
  // shot specific
  content?: string;
  aiPrompt?: string;
  dialogue?: string;
  musicSfx?: string;
  shotType?: string;
  cameraAngle?: string;
  movement?: string;
  focalLength?: string;
  duration?: number;
  notes?: string;
  // scene specific
  number?: string;
  name?: string;
  timeOfDay?: string;
  intExt?: string;
  location?: string;
  actors?: string;
  costume?: string;
  makeup?: string;
  props?: string;
}

export interface BreakdownResult {
  title?: string;
  synopsis?: string;
  items: StoryboardItemResult[];
}

export const generateSynopsis = async (shotsText: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `请根据以下分镜脚本的内容，生成一段约200字的故事梗概（Synopsis）：\n\n${shotsText}`,
  });
  return response.text || "";
};

export const breakdownScript = async (script: string, model: string = "gemini-3.1-pro-preview"): Promise<BreakdownResult> => {
  const response = await ai.models.generateContent({
    model: model, 
    contents: `作为一名资深的电影分镜师和导演，请对剧本进行深度视觉化拆解。
    你的任务是将剧本逻辑转化为一套极具电影感的镜头序列：
    1. 识别项目标题。
    2. 创作专业的故事梗概（约200字），概括视觉基调。
    3. 拆解为场景（Scene）与镜头（Shot）：
       - 使用专业的视觉语言描述画面。
       - **特别要求**：在关键环节增加“过场镜头”（如环境空镜、细节隐喻等），强化视觉节奏。
       - 精确匹配景别、角度、运动和焦段。
       - **重点要求**：深度解析剧中角色的“内心活动”和“小动作”，将这些细节合并提取倒该镜头的“备注（notes）”中。
       - **AI绘画提示词**：为每个镜头提供一段高质量的英文AI图片生成提示词（适用于Midjourney、可灵、即梦等），包含主体细节、环境光影、镜头语言和画面风格，存入 aiPrompt 字段。
    
    剧本内容：
    ${script}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "项目标题" },
          synopsis: { type: Type.STRING, description: "专业故事梗概" },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ["shot", "scene"] },
                // Shot fields
                content: { type: Type.STRING, description: "镜头视觉描述" },
                aiPrompt: { type: Type.STRING, description: "用于生成图片的 AI 提示词" },
                dialogue: { type: Type.STRING, description: "台词" },
                musicSfx: { type: Type.STRING, description: "音乐/音效" },
                shotType: { type: Type.STRING, description: "景别" },
                cameraAngle: { type: Type.STRING, description: "镜头角度" },
                movement: { type: Type.STRING, enum: ["1.静态镜头", "2.左右摇镜", "3.推进运镜", "4.拉远运镜", "5.平移运镜", "6.跟随运镜", "7.俯拍运镜", "8.仰拍运镜", "9.上升运镜", "10.下降运镜", "11.变焦推进", "12.变焦拉远", "13.环绕运镜", "14.旋转运镜", "15.晃动运镜"], description: "镜头运动" },
                focalLength: { type: Type.STRING, description: "焦段" },
                duration: { type: Type.NUMBER, description: "时长" },
                notes: { type: Type.STRING, description: "备注，重点提取输出角色的“内心活动”和“小动作”" },
                // Scene fields
                number: { type: Type.STRING, description: "场景编号" },
                name: { type: Type.STRING, description: "场景名称" },
                timeOfDay: { type: Type.STRING, description: "时间" },
                intExt: { type: Type.STRING, description: "内/外景" },
                location: { type: Type.STRING, description: "拍摄地点" },
                actors: { type: Type.STRING, description: "演员" },
                costume: { type: Type.STRING, description: "服装" },
                makeup: { type: Type.STRING, description: "化装" },
                props: { type: Type.STRING, description: "道具" }
              },
              required: ["type"]
            }
          }
        },
        required: ["items"]
      }
    }
  });

  try {
    return JSON.parse(response.text || '{"items":[]}');
  } catch (e) {
    console.error("Failed to parse AI breakdown:", e);
    return { items: [] };
  }
};

export const generateImage = async (prompt: string, aspectRatio: string = "16:9", referenceImages: string[] = []): Promise<string | undefined> => {
  const parts: any[] = [];
  
  // Add reference character images to ensure consistency
  for (const img of referenceImages) {
    if (img && img.startsWith('data:image')) {
      const [header, base64] = img.split(',');
      const mimeType = header.replace('data:', '').replace(';base64', '');
      parts.push({
        inlineData: {
          data: base64,
          mimeType: mimeType
        }
      });
    }
  }

  // Add the text prompt, instructing to retain character consistency if images are provided
  let finalPrompt = prompt;
  if (parts.length > 0) {
    finalPrompt = `Keep the character appearance (face, hair, clothes) consistent with the provided reference images. ${prompt}`;
  }
  
  parts.push({ text: finalPrompt });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: parts
    },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio as any
      }
    }
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return undefined;
};
