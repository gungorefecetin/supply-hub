import api from './axios'

export const ordersApi = {
  list(params = {}) {
    return api.get('/orders/', { params })
  },

  detail(id) {
    return api.get(`/orders/${id}/`)
  },

  create(data) {
    return api.post('/orders/create/', data)
  },

  updateStatus(id, status) {
    return api.patch(`/orders/${id}/status/`, { status })
  },

  customers() {
    return api.get('/orders/customers/')
  },
}
