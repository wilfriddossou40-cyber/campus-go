import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import FormAlert from '@/components/auth/FormAlert.jsx'
import FormField from '@/components/auth/FormField.jsx'
import PasswordField from '@/components/auth/PasswordField.jsx'
import SubmitButton from '@/components/auth/SubmitButton.jsx'
import { useAuth } from '@/context/AuthContext.js'
import AuthLayout from '@/layouts/AuthLayout.jsx'
import Link from '@/routes/Link.jsx'
import Navigate from '@/routes/Navigate.jsx'
import { useRouter } from '@/routes/routerContext.js'
import {
  extraireErreursChamps,
  extraireMessageApi,
} from '@/utils/erreursApi.js'
import { destinationSelonRole } from '@/utils/roles.js'

const schemaConnexion = z.object({
  identifiant: z
    .string()
    .trim()
    .min(1, "L'identifiant est obligatoire.")
    .max(150, "L'identifiant ne doit pas dépasser 150 caractères."),
  motDePasse: z
    .string()
    .min(1, 'Le mot de passe est obligatoire.')
    .max(128, 'Le mot de passe ne doit pas dépasser 128 caractères.'),
})

export default function ConnexionPage() {
  const { statut, utilisateur, connecter } = useAuth()
  const { location, navigate } = useRouter()
  const etatInitial = location.state ?? {}
  const inscriptionReussie = etatInitial.inscriptionReussie === true
  const deconnexionReussie = etatInitial.deconnexionReussie === true
  const emailInitial =
    typeof etatInitial.email === 'string' ? etatInitial.email : ''

  const [erreurGlobale, setErreurGlobale] = useState(null)
  const [enCours, setEnCours] = useState(false)
  const [aideMotDePasseVisible, setAideMotDePasseVisible] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemaConnexion),
    defaultValues: {
      identifiant: emailInitial,
      motDePasse: '',
    },
    mode: 'onTouched',
  })

  if (statut === 'authentifie' && utilisateur) {
    return <Navigate to={destinationSelonRole(utilisateur.role)} replace />
  }

  const chargement = enCours || isSubmitting

  const soumettre = async (donnees) => {
    if (enCours) {
      return
    }

    setEnCours(true)
    setErreurGlobale(null)

    try {
      const session = await connecter(donnees)
      navigate(destinationSelonRole(session?.role), { replace: true })
    } catch (erreur) {
      const erreursChamps = extraireErreursChamps(erreur)
      const entreesErreurs = Object.entries(erreursChamps)

      if (entreesErreurs.length > 0) {
        for (const [champ, message] of entreesErreurs) {
          setError(champ, { type: 'server', message })
        }
      } else {
        setErreurGlobale(
          extraireMessageApi(
            erreur,
            'Impossible de vous connecter. Veuillez réessayer.',
          ),
        )
      }
    } finally {
      setEnCours(false)
    }
  }

  return (
    <AuthLayout variant="connexion">
      <div className="w-full max-w-[430px] rounded-[22px] border border-campus-slate-200 bg-white p-6 shadow-[0_22px_55px_rgba(16,38,63,0.08)] sm:p-9 lg:p-10">
        <div>
          <h1 className="text-[32px] font-bold leading-[1.08] tracking-[-0.04em] text-campus-navy-950 sm:text-[36px]">
            Connexion
          </h1>
          <p className="mt-2 max-w-[310px] text-sm leading-6 text-slate-500">
            Connectez-vous pour accéder à votre espace.
          </p>
        </div>

        {inscriptionReussie && !erreurGlobale ? (
          <FormAlert variant="success" className="mt-5">
            Votre compte a été créé avec succès. Vous pouvez maintenant vous
            connecter.
          </FormAlert>
        ) : null}

        {deconnexionReussie && !erreurGlobale ? (
          <FormAlert variant="success" className="mt-5">
            Vous avez été déconnecté avec succès.
          </FormAlert>
        ) : null}

        {erreurGlobale ? (
          <FormAlert className="mt-5">{erreurGlobale}</FormAlert>
        ) : null}

        <form
          onSubmit={handleSubmit(soumettre)}
          noValidate
          aria-busy={chargement}
          className="mt-6 space-y-4"
        >
          <FormField
            id="identifiant"
            label="Adresse e-mail ou matricule"
            type="text"
            placeholder="prenom.nom@isgg.bj"
            autoComplete="username"
            required
            disabled={chargement}
            error={errors.identifiant?.message}
            {...register('identifiant')}
          />

          <div>
            <PasswordField
              id="motDePasse"
              label="Mot de passe"
              placeholder="Entrez votre mot de passe"
              autoComplete="current-password"
              required
              disabled={chargement}
              error={errors.motDePasse?.message}
              labelAction={
                <button
                  type="button"
                  onClick={() =>
                    setAideMotDePasseVisible((visible) => !visible)
                  }
                  aria-expanded={aideMotDePasseVisible}
                  aria-controls="aide-mot-de-passe"
                  className="rounded-sm text-[12px] font-semibold text-campus-teal-700 transition-colors hover:text-campus-navy-950 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
                >
                  Mot de passe oublié ?
                </button>
              }
              {...register('motDePasse')}
            />

            {aideMotDePasseVisible ? (
              <div id="aide-mot-de-passe" className="mt-3">
                <FormAlert variant="info">
                  La réinitialisation du mot de passe en ligne n&apos;est pas
                  encore disponible. Contactez l&apos;administration de
                  l&apos;ISGG pour retrouver l&apos;accès à votre compte.
                </FormAlert>
              </div>
            ) : null}
          </div>

          <div className="pt-1">
            <SubmitButton enCours={chargement} libelleEnCours="Connexion en cours…">
              Se connecter
            </SubmitButton>
          </div>
        </form>

        <div className="mt-6 border-t border-campus-slate-200 pt-5 text-center">
          <p className="text-[13px] leading-5 text-slate-500">
            Vous n&apos;avez pas encore de compte ?
          </p>
          <Link
            to="/inscription"
            className="mt-1 inline-flex rounded-sm text-sm font-bold text-campus-teal-700 underline decoration-campus-teal-700/50 underline-offset-4 transition-colors hover:text-campus-navy-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
          >
            Créer un compte
          </Link>
        </div>
      </div>
    </AuthLayout>
  )
}
