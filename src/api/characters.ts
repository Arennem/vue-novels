/**
 * 角色管理 API
 * 角色/演讲者列表、详情、更新、删除、重新注册声音
 */

import novelsRequest from './novels-client'
import type {
  CharacterPortrait,
  SpeakerProfile,
  PaginatedList,
} from '@/types/novels'

/**
 * 获取角色列表
 * @param novelId - 可选的小说 ID
 * @returns 角色列表
 */
export async function listCharacters(
  novelId?: string,
): Promise<{ characters: PaginatedList<SpeakerProfile> }> {
  const query = novelId ? `?novel_id=${encodeURIComponent(novelId)}` : ''
  return novelsRequest.get(
    `/characters${query}`,
  ) as unknown as Promise<{ characters: PaginatedList<SpeakerProfile> }>
}

/**
 * 获取角色详情
 * @param novelId - 小说 ID
 * @param roleName - 角色名
 * @returns 角色完整信息
 */
export async function getCharacterDetail(
  novelId: string,
  roleName: string,
): Promise<{
  novel_id: string
  role_name: string
  base_voice: string
  speaker_id: string
  description: string | null
  sample_audio_url: string | null
  portrait: CharacterPortrait | null
}> {
  return novelsRequest.get(
    `/characters/detail?novel_id=${encodeURIComponent(novelId)}&role_name=${encodeURIComponent(roleName)}`,
  ) as unknown as Promise<{
    novel_id: string
    role_name: string
    base_voice: string
    speaker_id: string
    description: string | null
    sample_audio_url: string | null
    portrait: CharacterPortrait | null
  }>
}

/**
 * 更新角色画像
 * @param novelId - 小说 ID
 * @param roleName - 角色名
 * @param portrait - 角色画像数据
 * @returns 更新结果
 */
export async function updateCharacterPortrait(
  novelId: string,
  roleName: string,
  portrait: CharacterPortrait,
): Promise<{ novel_id: string; role_name: string }> {
  return novelsRequest.post('/characters/update', {
    novel_id: novelId,
    role_name: roleName,
    portrait,
  }) as unknown as Promise<{ novel_id: string; role_name: string }>
}

/**
 * 删除角色声音
 * @param novelId - 小说 ID
 * @param roleName - 角色名
 * @returns 删除结果
 */
export async function deleteCharacter(
  novelId: string,
  roleName: string,
): Promise<{ role_name: string }> {
  return novelsRequest.post('/characters/delete', {
    novel_id: novelId,
    role_name: roleName,
  }) as unknown as Promise<{ role_name: string }>
}

/**
 * 手动注册角色声音
 * @param params - 注册参数
 * @returns 注册结果
 */
export async function registerSpeaker(params: {
  novel_id: string
  role_name: string
  base_voice?: string
  voice_description?: string
}): Promise<{ novel_id: string; role_name: string; base_voice: string; speaker_id: string }> {
  return novelsRequest.post('/novel/speakers/register', params) as unknown as Promise<{
    novel_id: string
    role_name: string
    base_voice: string
    speaker_id: string
  }>
}

/**
 * 重新生成角色声音
 * @param novelId - 小说 ID
 * @param roleName - 角色名
 * @param portraitOverride - 可选的角色画像覆盖
 * @returns 重新生成结果
 */
export async function regenerateSpeakerVoice(
  novelId: string,
  roleName: string,
  portraitOverride?: Partial<CharacterPortrait>,
): Promise<{
  novel_id: string
  role_name: string
  base_voice: string
  speaker_id: string
}> {
  return novelsRequest.post('/novel/speakers/regenerate', {
    novel_id: novelId,
    role_name: roleName,
    portrait_override: portraitOverride,
  }) as unknown as Promise<{
    novel_id: string
    role_name: string
    base_voice: string
    speaker_id: string
  }>
}
