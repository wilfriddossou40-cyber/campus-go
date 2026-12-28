import { createContext, useContext } from 'react'

export const RouterContext = createContext(null)

export function useRouter() {
  const contexte = useContext(RouterContext)
  if (!contexte) {
    throw new Error('useRouter doit être utilisé à l’intérieur de RouterProvider.')
  }
  return contexte
}
