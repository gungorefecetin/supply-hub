import { create } from 'zustand'

let nextId = 1

export const useNotificationStore = create((set, get) => ({
  notifications: [],

  get unreadCount() {
    return get().notifications.filter((n) => !n.read).length
  },

  addNotification: ({ type, title, message, data }) => {
    const notification = {
      id: nextId++,
      type,
      title,
      message,
      data,
      read: false,
      timestamp: new Date().toISOString(),
    }
    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50),
    }))
    return notification
  },

  markRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),

  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  clearAll: () => set({ notifications: [] }),
}))

// Selector for unread count (avoids re-render on every notification change)
export const selectUnreadCount = (state) =>
  state.notifications.filter((n) => !n.read).length
