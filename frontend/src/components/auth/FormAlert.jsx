import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

const styles = {
  error: 'border-red-200 bg-red-50 text-red-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  info: 'border-sky-200 bg-sky-50 text-sky-900',
}

const icones = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
}

export default function FormAlert({
  variant = 'error',
  children,
  className = '',
}) {
  const Icone = icones[variant] ?? AlertCircle

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] font-medium leading-5 ${
        styles[variant] ?? styles.error
      } ${className}`}
    >
      <Icone aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
