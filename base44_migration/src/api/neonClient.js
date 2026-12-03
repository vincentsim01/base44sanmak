const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('stockflow_token');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const payload = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
  return payload;
}

const ENTITY_TABLES = {
  Product: 'products', ProductCategory: 'product_categories', Supplier: 'suppliers',
  SupplierCategory: 'supplier_categories', ProductSupplier: 'product_suppliers',
  Customer: 'customers', StockMovement: 'stock_movements',
  CustomerTransaction: 'customer_transactions', WarehouseZone: 'warehouse_zones',
};
const entityPath = (name) => `/api/${ENTITY_TABLES[name]}`;
const clean = (obj = {}) => Object.fromEntries(Object.entries(obj).filter(([,v]) => v !== undefined));
function createEntity(name) {
  const path = entityPath(name);
  return {
    async list(sort, limit) {
      const opts = typeof sort === 'object' && sort ? sort : { sort, limit };
      const params = new URLSearchParams();
      if (opts.sort) params.set('sort', opts.sort);
      if (opts.limit) params.set('limit', opts.limit);
      return apiRequest(`${path}?${params}`);
    },
    async filter(query = {}, sort, limit) {
      const opts = typeof sort === 'object' && sort ? sort : { sort, limit };
      const params = new URLSearchParams({ filter: JSON.stringify(clean(query)) });
      if (opts.sort) params.set('sort', opts.sort);
      if (opts.limit) params.set('limit', opts.limit);
      return apiRequest(`${path}?${params}`);
    },
    async get(id) { return apiRequest(`${path}/${encodeURIComponent(id)}`); },
    async count(query = {}) { const params = new URLSearchParams({ filter: JSON.stringify(clean(query)) }); return (await apiRequest(`${path}/count?${params}`)).count; },
    async create(values) { return apiRequest(path, { method: 'POST', body: JSON.stringify(clean(values)) }); },
    async bulkCreate(rows) { return apiRequest(`${path}/bulk`, { method: 'POST', body: JSON.stringify((rows || []).map(clean)) }); },
    async update(id, values) { return apiRequest(`${path}/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(clean(values)) }); },
    async updateMany(query, values) { return apiRequest(`${path}/bulk`, { method: 'PATCH', body: JSON.stringify({ filter: clean(query), data: clean(values?.$set || values) }) }); },
    async delete(id) { return apiRequest(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
    async deleteMany(query = {}) { return apiRequest(`${path}/bulk`, { method: 'DELETE', body: JSON.stringify({ filter: clean(query) }) }); },
  };
}
export const db = { entities: Object.fromEntries(Object.keys(ENTITY_TABLES).map(name => [name, createEntity(name)])) };
