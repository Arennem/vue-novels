/**
 * Cloud Novels 专用 API 客户端
 * 基于 axios，支持响应信封解包、SSE、错误归类
 */

import axios from 'axios'
import type { AxiosInstance, AxiosResponse } from 'axios'
import type { ApiResponse } from '@/types/novels'

/** API 基础地址 */
export const API_BASE = 'http://localhost:3000'

/** 自定义错误类 */
export class ApiError extends Error {
  constructor(msg: string, public code?: number) {
    super(msg)
    this.name = 'ApiError'
  }
}

export class ValidationError extends Error {
  constructor(msg: string, public details?: unknown[]) {
    super(msg)
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends Error {
  constructor(msg: string) {
    super(msg)
    this.name = 'NotFoundError'
  }
}

export class UpstreamError extends Error {
  constructor(msg: string) {
    super(msg)
    this.name = 'UpstreamError'
  }
}

/** 创建 axios 实例 */
const novelsRequest: AxiosInstance = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

/** 响应拦截器：解 ApiResponse 信封 */
novelsRequest.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<unknown>>) => {
    const envelope = response.data
    if (envelope.status !== 0) {
      throw new ApiError(envelope.errorMsg ?? '业务错误', envelope.status)
    }
    return envelope.data as unknown as AxiosResponse
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response
      if (status === 422 && data?.details) {
        const msgs = data.details
          .map((d: { path: string; message: string }) => `${d.path}: ${d.message}`)
          .join('; ')
        throw new ValidationError(msgs, data.details)
      }
      if (status === 502) throw new UpstreamError(data?.errorMsg ?? '上游服务调用失败')
      if (status === 404) throw new NotFoundError(data?.errorMsg ?? '资源未找到')
      throw new ApiError(data?.errorMsg ?? `HTTP ${status}`, status)
    }
    throw error
  },
)

export default novelsRequest
