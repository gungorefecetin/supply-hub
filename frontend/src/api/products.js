import api from './axios'

export const productsApi = {
  list(params = {}) {
    return api.get('/products/', { params })
  },

  detail(slug) {
    return api.get(`/products/${slug}/`)
  },

  categories() {
    return api.get('/products/categories/')
  },

  create(data) {
    return api.post('/products/create/', data)
  },

  update(id, data) {
    return api.put(`/products/${id}/update/`, data)
  },

  delete(id) {
    return api.patch(`/products/${id}/delete/`)
  },
}
