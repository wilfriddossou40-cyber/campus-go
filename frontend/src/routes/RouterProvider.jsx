import { useCallback, useEffect, useMemo, useState } from 'react'
import { RouterContext } from '@/routes/routerContext.js'

function lireLocation() {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    state: window.history.state?.usr ?? null,
  }
}

export default function RouterProvider({ children }) {
  const [location, setLocation] = useState(lireLocation)

  useEffect(() => {
    const surPopState = () => setLocation(lireLocation())
    window.addEventListener('popstate', surPopState)
    return () => window.removeEventListener('popstate', surPopState)
  }, [])

  const navigate = useCallback((to, options = {}) => {
    const { replace = false, state = null } = options
    const cheminActuel = window.location.pathname
    const url = new URL(to, window.location.href)
    const prochaineLocation = {
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
      state,
    }
    const cible = `${prochaineLocation.pathname}${prochaineLocation.search}${prochaineLocation.hash}`

    if (replace) {
      window.history.replaceState({ usr: state }, '', cible)
    } else {
      window.history.pushState({ usr: state }, '', cible)
    }

    setLocation(prochaineLocation)

    if (prochaineLocation.pathname !== cheminActuel) {
      window.scrollTo(0, 0)
    }
  }, [])

  const valeur = useMemo(
    () => ({ location, navigate }),
    [location, navigate],
  )

  return (
    <RouterContext.Provider value={valeur}>
      {children}
    </RouterContext.Provider>
  )
}
