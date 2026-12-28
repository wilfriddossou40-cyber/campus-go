import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import FormField from '@/components/auth/FormField.jsx'

export default function PasswordField({
  id,
  label,
  error,
  labelAction,
  ...inputProps
}) {
  const [visible, setVisible] = useState(false)
  const libelleBouton = visible
    ? 'Masquer le mot de passe'
    : 'Afficher le mot de passe'

  return (
    <FormField
      id={id}
      label={label}
      labelAction={labelAction}
      error={error}
      type={visible ? 'text' : 'password'}
      rightAdornment={
        <button
          type="button"
          onClick={() => setVisible((etat) => !etat)}
          aria-label={libelleBouton}
          aria-pressed={visible}
          title={libelleBouton}
          className="grid size-8 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-campus-navy-950 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
        >
          {visible ? (
            <EyeOff aria-hidden="true" size={18} />
          ) : (
            <Eye aria-hidden="true" size={18} />
          )}
        </button>
      }
      {...inputProps}
    />
  )
}
