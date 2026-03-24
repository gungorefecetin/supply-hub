import { useAuthStore } from '@/store/authStore'

export const useAuth = () => {
  const store = useAuthStore()
  return {
    ...store,
    isAdmin: store.user?.role === 'admin',
    isSalesRep: store.user?.role === 'sales_rep',
    isCustomer: store.user?.role === 'customer',
  }
}
