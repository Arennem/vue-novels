/**
 * 预置音色 API
 */

import novelsRequest from './novels-client'
import type { VoiceInfo } from '@/types/novels'

/**
 * 获取预置音色列表（10 种）
 * @returns 音色列表
 */
export async function listVoices(): Promise<VoiceInfo[]> {
  return novelsRequest.get('/voices') as unknown as Promise<VoiceInfo[]>
}
