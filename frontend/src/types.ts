export interface Product {
  id: string
  name: string
  category: string
  vendorId: string
  vendor: string
  image: string
  unit: string
  description: string
  equivalentKey?: string
  badge?: string

  price: number
  rating: number
  reviews: number
  stock: number

  specs: string[]
}

export interface Vendor {
  id: string
  name: string
  location: string
  image: string
  specialty: string

  rating: number
  reviews: number
  products: number
  years: number

  verified: boolean
}

export interface CartItem {
  product: Product
  quantity: number
}

export type BackendRole = 'CUSTOMER' | 'VENDOR' | 'OPERATIONS_MANAGER' | 'SUPER_ADMIN'
export type UiRole = 'customer' | 'vendor' | 'admin' | 'operations'

export interface User {
  name: string
  email: string
  role: UiRole | BackendRole
}

export interface AuthResponse {
  token: string
  tokenType: string
  user: User
}