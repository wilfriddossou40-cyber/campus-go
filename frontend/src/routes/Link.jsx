import { useRouter } from '@/routes/routerContext.js'

export default function Link({
  to,
  replace = false,
  state = null,
  onClick,
  children,
  ...props
}) {
  const { navigate } = useRouter()

  const gererClic = (event) => {
    onClick?.(event)

    if (event.defaultPrevented) {
      return
    }
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    if (props.target && props.target !== '_self') {
      return
    }
    if (typeof to !== 'string' || !to.startsWith('/')) {
      return
    }

    event.preventDefault()
    navigate(to, { replace, state })
  }

  return (
    <a href={to} onClick={gererClic} {...props}>
      {children}
    </a>
  )
}
