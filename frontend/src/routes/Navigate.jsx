import { useEffect } from 'react'
import { useRouter } from '@/routes/routerContext.js'

export default function Navigate({ to, replace = false }) {
  const { navigate } = useRouter()

  useEffect(() => {
    navigate(to, { replace })
  }, [navigate, replace, to])

  return null
}
