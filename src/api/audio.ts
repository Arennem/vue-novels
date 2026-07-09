/**
 * 音频文件 URL 工具
 * 拼接音频文件完整 URL
 */

import { API_BASE } from './novels-client'

/**
 * 拼接章节音频完整 URL
 * @param relativePath - 相对路径（如 /xxx-yyy.mp3）
 * @returns 完整音频 URL
 */
export function getAudioUrl(relativePath: string | null): string | null {
  if (!relativePath) return null
  if (relativePath.startsWith('http')) return relativePath
  return `${API_BASE}${relativePath.startsWith('/') ? '' : '/'}${relativePath}`
}

/**
 * 获取角色示例音频 URL
 * @param filename - 文件名
 * @returns 完整音频 URL
 */
export function getSpeakerSampleUrl(filename: string): string {
  return `${API_BASE}/speaker-samples/${filename}`
}
