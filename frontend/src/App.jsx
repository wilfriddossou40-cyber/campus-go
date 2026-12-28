import AuthProvider from '@/context/AuthProvider.jsx'
import AppRoutes from '@/routes/AppRoutes.jsx'
import RouterProvider from '@/routes/RouterProvider.jsx'

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  )
}
