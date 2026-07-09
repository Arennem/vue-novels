import request from './request'

export interface LoginData {
  username: string
  password: string
}

export interface UserInfo {
  id: number
  username: string
  avatar?: string
  roles: string[]
}

export function login(data: LoginData) {
  return request.post('/user/login', data)
}

export function getUserInfo() {
  return request.get('/user/info')
}

export function logout() {
  return request.post('/user/logout')
}