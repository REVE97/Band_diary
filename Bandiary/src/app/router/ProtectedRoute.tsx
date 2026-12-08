type Props = {
  children: React.ReactNode
}
import { Navigate } from 'react-router-dom'

function ProtectedRoute({ children }: Props) {
  const loginUser = sessionStorage.getItem('bandiaryLoginUser')

  if (!loginUser) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute