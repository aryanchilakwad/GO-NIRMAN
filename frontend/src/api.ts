import axios from 'axios'
import type {
  Product,
  Vendor,
  User,
  AuthResponse
} from './types'

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:8080/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Attach the login token to API requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gonirman_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Clear stale/expired tokens on 401 responses outside auth endpoints
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url || ''
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('gonirman_token')
      }
    }
    return Promise.reject(error)
  }
)

// Handle backend error messages
function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.message ||
      'Something went wrong'
    )
  }

  return 'Something went wrong'
}

// Convert backend product into frontend format
function normalizeProduct(p: any): Product {
  return {
    id: String(p.id),
    name: p.name || '',
    category: p.category?.name || '',
    vendorId: String(p.vendor?.id || ''),
    vendor: p.vendor?.businessName || '',
    image: p.image || '',
    unit: p.unit || '',
    description: p.description || '',
    equivalentKey: p.equivalentKey || '',
    price: Number(p.price || 0),
    stock: Number(p.stock || 0),
    rating: 0,
    reviews: 0,
    specs: []
  }
}

// Convert backend vendor into frontend format
function normalizeVendor(v: any): Vendor {
  return {
    id: String(v.id),
    name: v.businessName || '',
    location: v.address || '',
    image: '',
    specialty: '',
    rating: 0,
    reviews: 0,
    products: 0,
    years: 0,
    verified: Boolean(v.active)
  }
}

// ==================== AUTH ====================

export async function login(
  email: string,
  password: string
): Promise<AuthResponse> {
  try {
    const { data } = await api.post('/auth/login', {
      email,
      password
    })

    if (data?.token) {
      localStorage.setItem('gonirman_token', data.token)
    }

    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function register(payload: {
  name: string
  email: string
  password: string
  phone: string
}): Promise<AuthResponse> {
  try {
    const { data } = await api.post('/auth/register', payload)

    if (data?.token) {
      localStorage.setItem('gonirman_token', data.token)
    }

    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await api.get('/auth/me')
  return data
}

export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout')
  } finally {
    localStorage.removeItem('gonirman_token')
  }
}

// ==================== CATALOG ====================

export async function getProducts(): Promise<Product[]> {
  try {
    const { data } = await api.get('/products')
    return data.map(normalizeProduct)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function getProduct(id: string): Promise<Product> {
  const { data } = await api.get(`/products/${id}`)
  return normalizeProduct(data)
}

export async function getVendors(): Promise<Vendor[]> {
  try {
    const { data } = await api.get('/vendors')
    return data.map(normalizeVendor)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function getCategories() {
  const { data } = await api.get('/categories')
  return data
}

export async function getVendorProducts(vendorId: string): Promise<Product[]> {
  const { data } = await api.get(`/vendors/${vendorId}/products`)
  return data.map(normalizeProduct)
}

export async function compareProducts(productId: string): Promise<Product[]> {
  const { data } = await api.get(`/products/${productId}/compare`)
  return data.map(normalizeProduct)
}

// ==================== VENDOR PRODUCT CRUD ====================

export interface VendorProductPayload {
  categoryId: number
  name: string
  equivalentKey: string
  description: string
  unit: string
  price: number
  stock: number
  image?: string
}

export async function createVendorProduct(payload: VendorProductPayload): Promise<Product> {
  try {
    const { data } = await api.post('/vendor/products', payload)
    return normalizeProduct(data)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function updateVendorProduct(
  id: string,
  payload: VendorProductPayload
): Promise<Product> {
  try {
    const { data } = await api.put(`/vendor/products/${id}`, payload)
    return normalizeProduct(data)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

// ==================== CART ====================

export async function getCart() {
  const { data } = await api.get('/cart')
  return data
}

export async function addCartItem(productId: string, quantity: number) {
  const { data } = await api.post('/cart/items', {
    productId: Number(productId),
    quantity
  })
  return data
}

export async function updateCartItem(productId: string, quantity: number) {
  const { data } = await api.put(`/cart/items/${productId}`, { quantity })
  return data
}

export async function removeCartItem(productId: string) {
  await api.delete(`/cart/items/${productId}`)
}

// ==================== CHECKOUT ====================

export async function checkout(deliveryAddress: string, paymentMethod: string) {
  try {
    const { data } = await api.post('/checkout', {
      deliveryAddress,
      paymentMethod
    })
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

// ==================== ORDERS ====================

export async function getOrders() {
  const { data } = await api.get('/orders')
  return data
}

export async function getOrder(id: string) {
  const { data } = await api.get(`/orders/${id}`)
  return data
}

export async function updateOrderStatus(id: string, status: string) {
  const { data } = await api.patch(`/orders/${id}/status`, { status })
  return data
}

export async function getVendorOrders() {
  const { data } = await api.get('/vendor/orders')
  return data
}

// ==================== SHIPMENT & PAYMENT ====================

export async function getOrderShipment(id: string) {
  const { data } = await api.get(`/orders/${id}/shipment`)
  return data
}

export async function updateOrderShipment(
  id: string,
  payload: {
    carrier: string
    trackingNumber: string
    status: 'PENDING' | 'IN_TRANSIT' | 'DELIVERED'
  }
) {
  try {
    const { data } = await api.put(`/orders/${id}/shipment`, payload)
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function getOrderPayment(id: string) {
  const { data } = await api.get(`/orders/${id}/payment`)
  return data
}

export async function updateOrderPayment(
  id: string,
  status: 'PENDING' | 'PAID' | 'FAILED'
) {
  try {
    const { data } = await api.patch(`/orders/${id}/payment`, { status })
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

// ==================== DASHBOARDS ====================

export async function getCustomerDashboard() {
  const { data } = await api.get('/customer/dashboard')
  return data
}

export async function getVendorDashboard() {
  const { data } = await api.get('/vendor/dashboard')
  return data
}

export async function getAdminDashboard() {
  const { data } = await api.get('/admin/dashboard')
  return data
}

export async function getOperationsDashboard() {
  const { data } = await api.get('/operations/dashboard')
  return data
}

// ==================== QUOTATIONS ====================

export async function getQuotations() {
  const { data } = await api.get('/quotations')
  return data
}

export async function requestQuotation(productId: string, quantity: number, notes: string) {
  try {
    const { data } = await api.post('/quotations', {
      productId: Number(productId),
      quantity,
      notes
    })
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function setQuotationPrice(id: string, quotedPrice: number) {
  try {
    const { data } = await api.patch(`/quotations/${id}/price`, { quotedPrice })
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function decideQuotation(id: string, status: 'ACCEPTED' | 'REJECTED') {
  try {
    const { data } = await api.patch(`/quotations/${id}/decision`, { status })
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

// ==================== NOTIFICATIONS ====================

export async function getNotifications() {
  const { data } = await api.get('/notifications')
  return data
}

export async function markNotificationRead(id: string) {
  const { data } = await api.patch(`/notifications/${id}/read`)
  return data
}

// ==================== ADMIN ====================

export async function getAdminUsers() {
  const { data } = await api.get('/admin/users')
  return data
}

export async function getAdminVendors() {
  const { data } = await api.get('/admin/vendors')
  return data
}

export async function setVendorActive(id: string, active: boolean) {
  try {
    const { data } = await api.patch(`/admin/vendors/${id}/active`, { active })
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}