import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { Alert, AlertTitle, Box, Snackbar } from '@mui/material'
import { toDisplayText } from '../lib/api'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    setToasts((current) => [
      ...current,
      {
        id,
        severity: 'info',
        duration: 5000,
        ...toast,
      },
    ])
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const value = useMemo(() => ({ showToast, removeToast }), [showToast, removeToast])

  return (
    <ToastContext.Provider value={value}>
      {children}

      <Box sx={{ position: 'fixed', right: 20, bottom: 20, zIndex: 2000 }}>
        {toasts.map((toast, index) => (
          <Snackbar
            key={toast.id}
            open
            autoHideDuration={toast.duration}
            onClose={() => removeToast(toast.id)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            sx={{
              position: 'absolute',
              right: 0,
              bottom: index * 88,
            }}
          >
            <Alert
              onClose={() => removeToast(toast.id)}
              severity={toast.severity}
              variant="filled"
              sx={{ minWidth: 320, maxWidth: 420, alignItems: 'flex-start' }}
            >
              {toast.title ? <AlertTitle>{toast.title}</AlertTitle> : null}
              {toDisplayText(toast.message)}
            </Alert>
          </Snackbar>
        ))}
      </Box>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast must be used inside ToastProvider')
  }

  return context
}
