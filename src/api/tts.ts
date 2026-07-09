/**
 * TTS 试听 API
 * POST /tts 返回裸二进制音频流
 */

import { API_BASE } from './novels-client'

/**
 * 单段试听合成
 * POST /tts 返回裸二进制流，使用 URL.createObjectURL(blob) 播放
 * @param params - TTS 合成参数
 * @returns 音频 Blob
 */
export async function synthesizeTts(params: {
  text: string
  voice?: string
  speed?: number
  format?: 'mp3' | 'wav' | 'pcm'
  emotion?: string
}): Promise<Blob> {
  const response = await fetch(`${API_BASE}/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: params.text,
      voice: params.voice ?? 'longxiaochun',
      speed: params.speed ?? 1.0,
      format: params.format ?? 'mp3',
      emotion: params.emotion,
    }),
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.errorMsg ?? `TTS 合成失败 (${response.status})`)
  }

  return response.blob()
}
