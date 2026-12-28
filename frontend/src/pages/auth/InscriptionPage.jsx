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
import { inscrireEtudiant } from '@/services/authService.js'
import {
  extraireErreursChamps,
  extraireMessageApi,
} from '@/utils/erreursApi.js'
import { destinationSelonRole } from '@/utils/roles.js'

const MESSAGE_MOT_DE_PASSE =
  'Le mot de passe doit contenir entre 8 et 128 caractères.'

const schemaInscription = z
  .object({
    nom: z
      .string()
      .trim()
      .min(1, 'Le nom est obligatoire.')
      .max(100, 'Le nom ne doit pas dépasser 100 caractères.'),
    prenom: z
      .string()
      .trim()
      .min(1, 'Le prénom est obligatoire.')
      .max(100, 'Le prénom ne doit pas dépasser 100 caractères.'),
    matricule: z
      .string()
      .trim()
      .min(1, 'Le matricule est obligatoire.')
      .max(50, 'Le matricule ne doit pas dépasser 50 caractères.'),
    email: z
      .string()
      .trim()
      .min(1, "L'email est obligatoire.")
      .max(150, "L'email ne doit pas dépasser 150 caractères.")
      .email("L'email n'est pas valide."),
    filiere: z
      .string()
      .trim()
      .min(1, 'La filière est obligatoire.')
      .max(100, 'La filière ne doit pas dépasser 100 caractères.'),
    niveau: z
      .string()
      .trim()
      .min(1, 'Le niveau est obligatoire.')
      .max(50, 'Le niveau ne doit pas dépasser 50 caractères.'),
    motDePasse: z
      .string()
      .min(1, 'Le mot de passe est obligatoire.')
      .min(8, MESSAGE_MOT_DE_PASSE)
      .max(128, MESSAGE_MOT_DE_PASSE),
    confirmationMotDePasse: z
      .string()
      .min(1, 'Veuillez confirmer votre mot de passe.'),
    accepteCgu: z
      .boolean()
      .refine((valeur) => valeur === true, {
        message: "Vous devez accepter les conditions d'utilisation.",
      }),
  })
  .refine((donnees) => donnees.motDePasse === donnees.confirmationMotDePasse, {
    path: ['confirmationMotDePasse'],
    message: 'Les mots de passe ne correspondent pas.',
  })

const valeursInitiales = {
  nom: '',
  prenom: '',
  matricule: '',
  email: '',
  filiere: '',
  niveau: '',
  motDePasse: '',
  confirmationMotDePasse: '',
  accepteCgu: false,
}

export default function InscriptionPage() {
  const { statut, utilisateur } = useAuth()
  const { navigate } = useRouter()
  const [erreurGlobale, setErreurGlobale] = useState(null)
  const [enCours, setEnCours] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemaInscription),
    defaultValues: valeursInitiales,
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
      const etudiant = await inscrireEtudiant(donnees)
      navigate('/connexion', {
        replace: true,
        state: {
          inscriptionReussie: true,
          email: etudiant?.email ?? donnees.email,
        },
      })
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
            'Impossible de créer le compte. Veuillez réessayer.',
          ),
        )
      }
    } finally {
      setEnCours(false)
    }
  }

  return (
    <AuthLayout variant="inscription">
      <div className="w-full max-w-[500px] rounded-[22px] border border-campus-slate-200 bg-white p-6 shadow-[0_22px_55px_rgba(16,38,63,0.08)] sm:p-9 lg:p-10">
        <div>
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.035em] text-campus-navy-950 sm:text-[30px]">
            Créer un compte étudiant
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Rejoignez CAMPUS GO et réservez vos sorties.
          </p>
        </div>

        {erreurGlobale ? (
          <FormAlert className="mt-5">{erreurGlobale}</FormAlert>
        ) : null}

        <form
          onSubmit={handleSubmit(soumettre)}
          noValidate
          aria-busy={chargement}
          className="mt-6"
        >
          <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            <FormField
              id="nom"
              label="Nom"
              placeholder="Ex : Houngbédji"
              autoComplete="family-name"
              required
              disabled={chargement}
              error={errors.nom?.message}
              {...register('nom')}
            />
            <FormField
              id="prenom"
              label="Prénom"
              placeholder="Ex : Espoir"
              autoComplete="given-name"
              required
              disabled={chargement}
              error={errors.prenom?.message}
              {...register('prenom')}
            />
            <FormField
              id="matricule"
              label="Matricule"
              placeholder="Ex : ISGG-2026-0418"
              autoComplete="off"
              required
              disabled={chargement}
              error={errors.matricule?.message}
              className="sm:col-span-2"
              {...register('matricule')}
            />
            <FormField
              id="email"
              label="Adresse e-mail"
              type="email"
              placeholder="prenom.nom@isgg.bj"
              autoComplete="email"
              required
              disabled={chargement}
              error={errors.email?.message}
              className="sm:col-span-2"
              {...register('email')}
            />
            <FormField
              id="filiere"
              label="Filière"
              placeholder="Saisissez votre filière"
              autoComplete="off"
              required
              disabled={chargement}
              error={errors.filiere?.message}
              {...register('filiere')}
            />
            <FormField
              id="niveau"
              label="Niveau"
              placeholder="Saisissez votre niveau"
              autoComplete="off"
              required
              disabled={chargement}
              error={errors.niveau?.message}
              {...register('niveau')}
            />
            <PasswordField
              id="motDePasse"
              label="Mot de passe"
              placeholder="Créez un mot de passe"
              autoComplete="new-password"
              required
              disabled={chargement}
              error={errors.motDePasse?.message}
              className="sm:col-span-2"
              {...register('motDePasse')}
            />
            <PasswordField
              id="confirmationMotDePasse"
              label="Confirmer le mot de passe"
              placeholder="Confirmez le mot de passe"
              autoComplete="new-password"
              required
              disabled={chargement}
              error={errors.confirmationMotDePasse?.message}
              className="sm:col-span-2"
              {...register('confirmationMotDePasse')}
            />

            <div className="sm:col-span-2">
              <div className="flex items-start gap-2.5">
                <input
                  id="accepteCgu"
                  type="checkbox"
                  required
                  disabled={chargement}
                  aria-invalid={errors.accepteCgu ? 'true' : undefined}
                  aria-describedby={
                    errors.accepteCgu ? 'accepteCgu-erreur' : undefined
                  }
                  className="mt-0.5 size-4 shrink-0 rounded border-campus-slate-200 accent-campus-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed"
                  {...register('accepteCgu')}
                />
                <label
                  htmlFor="accepteCgu"
                  className="text-[13px] leading-5 text-slate-600"
                >
                  J&apos;accepte les conditions d&apos;utilisation
                </label>
              </div>
              {errors.accepteCgu ? (
                <p
                  id="accepteCgu-erreur"
                  className="mt-1.5 text-xs font-medium leading-5 text-red-600"
                >
                  {errors.accepteCgu.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-5">
            <SubmitButton
              enCours={chargement}
              libelleEnCours="Création du compte…"
            >
              Créer mon compte
            </SubmitButton>
          </div>
        </form>

        <div className="mt-6 border-t border-campus-slate-200 pt-5 text-center">
          <p className="text-[13px] leading-6 text-slate-500">
            Vous avez déjà un compte ?{' '}
            <Link
              to="/connexion"
              className="rounded-sm font-bold text-campus-teal-700 underline decoration-campus-teal-700/50 underline-offset-4 transition-colors hover:text-campus-navy-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
            >
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  )
}
