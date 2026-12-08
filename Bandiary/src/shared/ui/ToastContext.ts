import { createContext } from 'react'

const ToastContext = createContext<{ showToast: (message: string) => void } | null>(null)

export default ToastContext
