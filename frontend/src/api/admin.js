import api from './axios'

export const adminApi = {
  getDashboard() {
    return api.get('/admin/dashboard/')
  },

  getUsers() {
    return api.get('/admin/users/')
  },

  updateUser(id, data) {
    return api.patch(`/admin/users/${id}/`, data)
  },

  getSalesReps() {
    return api.get('/admin/sales-reps/')
  },
}
