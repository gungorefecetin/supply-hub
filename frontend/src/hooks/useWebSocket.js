import { useEffect, useRef, useState, useCallback } from 'react'

const WS_BASE = `ws://${window.location.hostname}:8000`
const MAX_RECONNECT_DELAY = 30000

export default function useWebSocket(path) {
  const [lastMessage, setLastMessage] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  const wsRef = useRef(null)
  const reconnectTimer = useRef(null)
  const reconnectAttempt = useRef(0)
  const unmounted = useRef(false)

  const connect = useCallback(() => {
    if (unmounted.current) return

    const token = localStorage.getItem('accessToken')
    if (!token) return

    const url = `${WS_BASE}${path}?token=${token}`
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onopen = () => {
      reconnectAttempt.current = 0
      setIsConnected(true)
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        setLastMessage(data)
      } catch {
        // ignore non-JSON messages
      }
    }

    ws.onclose = (event) => {
      setIsConnected(false)
      wsRef.current = null

      // 4001 = auth failed — don't reconnect
      if (event.code === 4001 || unmounted.current) return

      // Exponential backoff: 1s, 2s, 4s, 8s, ... max 30s
      const delay = Math.min(
        1000 * Math.pow(2, reconnectAttempt.current),
        MAX_RECONNECT_DELAY
      )
      reconnectAttempt.current += 1
      reconnectTimer.current = setTimeout(connect, delay)
    }

    ws.onerror = () => {
      // onclose will fire after this — reconnection handled there
    }
  }, [path])

  useEffect(() => {
    unmounted.current = false
    connect()

    return () => {
      unmounted.current = true
      clearTimeout(reconnectTimer.current)
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [connect])

  return { lastMessage, isConnected }
}
