import { useEffect, useState, type FormEvent } from 'react'
import {
  createVendorProduct,
  decideQuotation,
  getCategories,
  getQuotations,
  requestQuotation,
  setQuotationPrice,
  updateOrderPayment,
  updateOrderShipment,
  updateOrderStatus,
  updateVendorProduct,
  type VendorProductPayload,
} from '../api'
import type { Product } from '../types'

interface CategoryOption {
  id: number
  name: string
}

export function VendorProductsPanel({
  products,
  onNotify,
  onRefreshCatalog,
}: {
  products: Product[]
  onNotify: (msg: string) => void
  onRefreshCatalog: () => Promise<void>
}) {
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<VendorProductPayload>({
    categoryId: 1,
    name: '',
    equivalentKey: '',
    description: '',
    unit: 'bag',
    price: 0,
    stock: 0,
    image: '',
  })

  useEffect(() => {
    getCategories()
      .then((rows) => {
        if (!Array.isArray(rows)) return
        const mapped = rows.map((r: any) => ({ id: Number(r.id), name: String(r.name) }))
        setCategories(mapped)
        if (mapped.length && !editingId) {
          setForm((prev) => ({ ...prev, categoryId: mapped[0].id }))
        }
      })
      .catch(() => {})
  }, [editingId])

  function startEdit(product: Product) {
    setEditingId(product.id)
    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === String(product.category).toLowerCase()
    )
    setForm({
      categoryId: matchedCat?.id ?? 1,
      name: product.name,
      equivalentKey: product.equivalentKey || product.name.toLowerCase().replace(/\s+/g, '-'),
      description: product.description || '',
      unit: product.unit || 'bag',
      price: product.price,
      stock: product.stock,
      image: product.image || '',
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm({
      categoryId: categories[0]?.id ?? 1,
      name: '',
      equivalentKey: '',
      description: '',
      unit: 'bag',
      price: 0,
      stock: 0,
      image: '',
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const payload: VendorProductPayload = {
        ...form,
        name: form.name.trim(),
        equivalentKey: (form.equivalentKey || form.name).trim().toLowerCase().replace(/\s+/g, '-'),
        price: Number(form.price),
        stock: Number(form.stock),
      }
      if (editingId) {
        await updateVendorProduct(editingId, payload)
        onNotify(`Updated ${payload.name}`)
      } else {
        await createVendorProduct(payload)
        onNotify(`Created ${payload.name}`)
      }
      await onRefreshCatalog()
      resetForm()
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="vendor-crud-section">
      <form className="profile-form" onSubmit={handleSubmit}>
        <h3>{editingId ? `Edit product #${editingId}` : 'Add new product'}</h3>
        <label className="form-field">
          Category
          <select
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
          >
            {categories.length ? (
              categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))
            ) : (
              <option value={1}>Default (#1)</option>
            )}
          </select>
        </label>
        <label className="form-field">
          Product name
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. OPC 53 Grade Cement"
          />
        </label>
        <label className="form-field">
          Equivalent key
          <input
            value={form.equivalentKey}
            onChange={(e) => setForm({ ...form, equivalentKey: e.target.value })}
            placeholder="opc-53-cement"
          />
        </label>
        <label className="form-field">
          Unit
          <input
            required
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
            placeholder="bag / kg / bundle"
          />
        </label>
        <label className="form-field">
          Price (₹)
          <input
            required
            type="number"
            min={0}
            step="0.01"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
          />
        </label>
        <label className="form-field">
          Stock
          <input
            required
            type="number"
            min={0}
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
          />
        </label>
        <label className="form-field">
          Image URL
          <input
            value={form.image || ''}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            placeholder="https://..."
          />
        </label>
        <label className="form-field">
          Description
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Grade, ISI mark, notes"
          />
        </label>
        <div className="dashboard-action-row">
          <button className="button button-dark" type="submit" disabled={saving}>
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create product'}
          </button>
          {editingId && (
            <button className="button button-outline" type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="dashboard-table">
        <div className="dashboard-table-head product-table-head">
          <span>PRODUCT</span>
          <span>PRICE</span>
          <span>STOCK</span>
          <span>KEY</span>
          <span>ACTION</span>
        </div>
        {products.map((product) => (
          <div className="dashboard-table-row product-table-row" key={product.id}>
            <span className="dashboard-product">
              {product.image && <img src={product.image} alt="" />}
              {product.name}
            </span>
            <strong>₹{product.price.toLocaleString('en-IN')}</strong>
            <span>{product.stock} {product.unit}</span>
            <span>{product.equivalentKey || '—'}</span>
            <button className="status-pill" type="button" onClick={() => startEdit(product)}>
              Edit
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function QuotationsPanel({
  role,
  products,
  onNotify,
}: {
  role: 'customer' | 'vendor' | 'admin' | 'operations'
  products: Product[]
  onNotify: (msg: string) => void
}) {
  const [quotes, setQuotes] = useState<any[]>([])
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({})
  const [productId, setProductId] = useState(products[0]?.id || '')
  const [quantity, setQuantity] = useState(10)
  const [notes, setNotes] = useState('')

  async function loadQuotes() {
    try {
      const data = await getQuotations()
      if (Array.isArray(data)) setQuotes(data)
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load quotations')
    }
  }

  useEffect(() => {
    void loadQuotes()
  }, [])

  useEffect(() => {
    if (!productId && products[0]?.id) setProductId(products[0].id)
  }, [products, productId])

  async function handleRequest(event: FormEvent) {
    event.preventDefault()
    if (!productId) return
    try {
      await requestQuotation(productId, Number(quantity), notes.trim())
      setNotes('')
      await loadQuotes()
      onNotify('Quotation requested')
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to request quotation')
    }
  }

  return (
    <div className="quotes-section">
      {role === 'customer' && (
        <form className="profile-form" onSubmit={handleRequest}>
          <h3>Request a bulk quote</h3>
          <label className="form-field">
            Material
            <select value={productId} onChange={(e) => setProductId(e.target.value)}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.vendor})
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Quantity
            <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
          </label>
          <label className="form-field">
            Notes
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery window or grade notes" />
          </label>
          <button className="button button-dark" type="submit">Request quote</button>
        </form>
      )}

      <div className="dashboard-table">
        <div className="dashboard-table-head">
          <span>QUOTE</span>
          <span>MATERIAL</span>
          <span>QTY</span>
          <span>PRICE</span>
          <span>ACTIONS</span>
        </div>
        {quotes.length ? (
          quotes.map((q: any) => (
            <div className="dashboard-table-row" key={q.id}>
              <b>#{q.id} · {q.status}</b>
              <span>{q.product?.name || 'Material'}</span>
              <span>{q.quantity}</span>
              <strong>{q.quotedPrice != null ? `₹${Number(q.quotedPrice).toLocaleString('en-IN')}` : 'Pending'}</strong>
              <span className="dashboard-action-row">
                {(role === 'vendor' || role === 'admin') && q.status === 'REQUESTED' && (
                  <>
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      placeholder="Quote ₹"
                      value={priceDrafts[String(q.id)] ?? ''}
                      onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [String(q.id)]: e.target.value }))}
                    />
                    <button
                      className="status-pill done"
                      type="button"
                      onClick={async () => {
                        const val = Number(priceDrafts[String(q.id)])
                        if (!val) return
                        await setQuotationPrice(String(q.id), val)
                        await loadQuotes()
                        onNotify(`Quote #${q.id} priced`)
                      }}
                    >
                      Send quote
                    </button>
                  </>
                )}
                {role === 'customer' && q.status === 'QUOTED' && (
                  <>
                    <button
                      className="status-pill done"
                      type="button"
                      onClick={async () => {
                        await decideQuotation(String(q.id), 'ACCEPTED')
                        await loadQuotes()
                        onNotify(`Quote #${q.id} accepted`)
                      }}
                    >
                      Accept
                    </button>
                    <button
                      className="status-pill"
                      type="button"
                      onClick={async () => {
                        await decideQuotation(String(q.id), 'REJECTED')
                        await loadQuotes()
                        onNotify(`Quote #${q.id} rejected`)
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
              </span>
            </div>
          ))
        ) : (
          <div className="dashboard-table-row">
            <b>—</b>
            <span>No quotations yet</span>
            <span>—</span>
            <strong>—</strong>
            <span />
          </div>
        )}
      </div>
    </div>
  )
}

export function OrderFulfillmentPanel({
  orders,
  canManage,
  onNotify,
  onReloadOrders,
}: {
  orders: any[]
  canManage: boolean
  onNotify: (msg: string) => void
  onReloadOrders: () => Promise<void>
}) {
  const [carrierByOrder, setCarrierByOrder] = useState<Record<string, string>>({})
  const [trackingByOrder, setTrackingByOrder] = useState<Record<string, string>>({})

  if (!canManage || !orders.length) return null

  return (
    <div className="dashboard-table">
      <div className="dashboard-table-head">
        <span>ORDER</span>
        <span>STATUS</span>
        <span>SHIPMENT</span>
        <span>PAYMENT</span>
        <span>SAVE</span>
      </div>
      {orders.map((order: any) => {
        const key = String(order.id)
        return (
          <div className="dashboard-table-row" key={order.id}>
            <b>#{order.id}</b>
            <select
              defaultValue={order.status || 'PLACED'}
              onChange={async (e) => {
                await updateOrderStatus(key, e.target.value)
                await onReloadOrders()
                onNotify(`Order #${order.id} → ${e.target.value}`)
              }}
            >
              {['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <span className="dashboard-action-row">
              <input
                placeholder="Carrier"
                value={carrierByOrder[key] ?? ''}
                onChange={(e) => setCarrierByOrder((p) => ({ ...p, [key]: e.target.value }))}
              />
              <input
                placeholder="Tracking #"
                value={trackingByOrder[key] ?? ''}
                onChange={(e) => setTrackingByOrder((p) => ({ ...p, [key]: e.target.value }))}
              />
            </span>
            <select
              defaultValue="PENDING"
              onChange={async (e) => {
                await updateOrderPayment(key, e.target.value as 'PENDING' | 'PAID' | 'FAILED')
                onNotify(`Payment updated for #${order.id}`)
              }}
            >
              {['PENDING', 'PAID', 'FAILED'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <button
              className="status-pill done"
              type="button"
              onClick={async () => {
                await updateOrderShipment(key, {
                  carrier: (carrierByOrder[key] || 'GoNirman Fleet').trim(),
                  trackingNumber: (trackingByOrder[key] || `TRK-${order.id}`).trim(),
                  status: 'IN_TRANSIT',
                })
                await onReloadOrders()
                onNotify(`Shipment saved for #${order.id}`)
              }}
            >
              Ship
            </button>
          </div>
        )
      })}
    </div>
  )
}