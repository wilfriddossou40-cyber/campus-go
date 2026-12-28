import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import FormAlert from '@/components/auth/FormAlert.jsx'
import FormField from '@/components/auth/FormField.jsx'
import EtatVide from '@/components/common/EtatVide.jsx'
import FormTextarea from '@/components/forms/FormTextarea.jsx'
import AppFooter from '@/components/navigation/AppFooter.jsx'
import AppHeader from '@/components/navigation/AppHeader.jsx'
import StatutBadge from '@/components/outings/StatutBadge.jsx'
import ProtectedRoute from '@/routes/ProtectedRoute.jsx'
import Link from '@/routes/Link.jsx'
import { useRouter } from '@/routes/routerContext.js'
import {
  creerSortie,
  listerMesSorties,
  modifierSortie,
  publierSortie,
  supprimerImageCouverture,
  televerserImageCouverture,
} from '@/services/sortiesService.js'
import {
  extraireErreursChamps,
  extraireMessageProbleme,
} from '@/utils/erreursApi.js'
import { ROLE_ORGANISATEUR } from '@/utils/roles.js'
import {
  estModifiable,
  libelleStatut,
  versDateInput,
  versHeureInput,
  visuelSortie,
} from '@/utils/sorties.js'

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const HEURE_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/
const MONTANT_REGEX = /^\d+([.,]\d{1,2})?$/
const TYPES_IMAGE_ACCEPTES = ['image/jpeg', 'image/png', 'image/webp']
const TAILLE_MAX_IMAGE = 5 * 1024 * 1024

function messageErreurImage(erreur) {
  return (
    extraireErreursChamps(erreur).imageCouverture ||
    extraireMessageProbleme(
      erreur,
      'L’image de couverture n’a pas pu être enregistrée. Veuillez réessayer.',
    )
  )
}

const SUGGESTIONS_TYPE = [
  'Visite d’entreprise',
  'Voyage d’étude',
  'Conférence',
  'Excursion',
  'Randonnée',
  'Atelier',
]

const VALEURS_VIDES = {
  titre: '',
  description: '',
  typeSortie: '',
  lieu: '',
  dateSortie: '',
  heureDebut: '',
  heureFin: '',
  nombrePlaces: '',
  publicConcerne: '',
  prix: '0',
  dateLimiteReservation: '',
}

function dateEstValide(valeur) {
  if (!DATE_REGEX.test(valeur)) {
    return false
  }
  const [annee, mois, jour] = valeur.split('-').map(Number)
  const date = new Date(Date.UTC(annee, mois - 1, jour))
  return (
    date.getUTCFullYear() === annee &&
    date.getUTCMonth() === mois - 1 &&
    date.getUTCDate() === jour
  )
}

function minutesDepuisHeure(valeur) {
  const [heures, minutes] = valeur.split(':').map(Number)
  return heures * 60 + minutes
}

const schemaSortie = z
  .object({
    titre: z
      .string()
      .trim()
      .min(1, 'Le titre est obligatoire.')
      .max(150, 'Le titre ne doit pas dépasser 150 caractères.'),
    description: z
      .string()
      .trim()
      .min(1, 'La description est obligatoire.'),
    typeSortie: z
      .string()
      .trim()
      .min(1, 'Le type de sortie est obligatoire.')
      .max(100, 'Le type de sortie ne doit pas dépasser 100 caractères.'),
    lieu: z
      .string()
      .trim()
      .min(1, 'Le lieu est obligatoire.')
      .max(200, 'Le lieu ne doit pas dépasser 200 caractères.'),
    dateSortie: z
      .string()
      .trim()
      .min(1, 'La date de la sortie est obligatoire.')
      .refine(dateEstValide, 'La date de la sortie n’est pas valide.'),
    heureDebut: z
      .string()
      .trim()
      .min(1, "L'heure de début est obligatoire.")
      .regex(HEURE_REGEX, "L'heure de début n'est pas valide."),
    heureFin: z
      .string()
      .trim()
      .refine(
        (valeur) => valeur === '' || HEURE_REGEX.test(valeur),
        "L'heure de fin n'est pas valide.",
      ),
    dateLimiteReservation: z
      .string()
      .trim()
      .min(1, 'La date limite de réservation est obligatoire.')
      .refine(
        dateEstValide,
        'La date limite de réservation n’est pas valide.',
      ),
    nombrePlaces: z
      .string()
      .trim()
      .min(1, 'Le nombre de places est obligatoire.')
      .regex(/^\d+$/, 'Le nombre de places doit être un nombre entier.')
      .refine((valeur) => {
        const nombre = Number(valeur)
        return nombre >= 1 && nombre <= 100000
      }, 'Le nombre de places doit être compris entre 1 et 100 000.'),
    publicConcerne: z
      .string()
      .trim()
      .min(1, 'Le public concerné est obligatoire.')
      .max(150, 'Le public concerné ne doit pas dépasser 150 caractères.'),
    prix: z
      .string()
      .trim()
      .min(1, 'Le montant des frais est obligatoire (0 si la sortie est gratuite).')
      .regex(
        MONTANT_REGEX,
        'Le montant doit être un nombre positif (ex. 2500 ou 2500,50).',
      )
      .refine(
        (valeur) => Number(valeur.replace(',', '.')) <= 10000000,
        'Le montant ne doit pas dépasser 10 000 000 FCFA.',
      ),
  })
  .superRefine((donnees, contexte) => {
    const dateSortieValide = dateEstValide(donnees.dateSortie)
    const heureDebutValide = HEURE_REGEX.test(donnees.heureDebut)

    if (dateSortieValide && heureDebutValide) {
      const debut = Date.parse(
        `${donnees.dateSortie}T${donnees.heureDebut}:00Z`,
      )
      if (debut <= Date.now()) {
        contexte.addIssue({
          code: 'custom',
          path: ['dateSortie'],
          message: "La date et l'heure de début doivent être dans le futur.",
        })
      }
    }

    if (
      donnees.heureFin &&
      HEURE_REGEX.test(donnees.heureFin) &&
      heureDebutValide &&
      minutesDepuisHeure(donnees.heureFin) <=
        minutesDepuisHeure(donnees.heureDebut)
    ) {
      contexte.addIssue({
        code: 'custom',
        path: ['heureFin'],
        message: "L'heure de fin doit être postérieure à l'heure de début.",
      })
    }

    if (dateEstValide(donnees.dateLimiteReservation)) {
      const limite = Date.parse(
        `${donnees.dateLimiteReservation}T23:59:59Z`,
      )
      if (limite <= Date.now()) {
        contexte.addIssue({
          code: 'custom',
          path: ['dateLimiteReservation'],
          message: 'La date limite de réservation doit être dans le futur.',
        })
      }
      if (
        dateSortieValide &&
        donnees.dateLimiteReservation >= donnees.dateSortie
      ) {
        contexte.addIssue({
          code: 'custom',
          path: ['dateLimiteReservation'],
          message:
            'La date limite de réservation doit être antérieure à la date de la sortie.',
        })
      }
    }
  })

function valeursDepuisSortie(sortie) {
  return {
    titre: sortie.titre ?? '',
    description: sortie.description ?? '',
    typeSortie: sortie.typeSortie ?? '',
    lieu: sortie.lieu ?? '',
    dateSortie: versDateInput(sortie.dateSortie),
    heureDebut: versHeureInput(sortie.heureDebut),
    heureFin: sortie.heureFin ? versHeureInput(sortie.heureFin) : '',
    nombrePlaces:
      sortie.nombrePlaces !== null && sortie.nombrePlaces !== undefined
        ? String(sortie.nombrePlaces)
        : '',
    publicConcerne: sortie.publicConcerne ?? '',
    prix:
      sortie.prix !== null && sortie.prix !== undefined
        ? String(sortie.prix)
        : '0',
    dateLimiteReservation: versDateInput(sortie.dateLimiteReservation),
  }
}

function AideChamp({ children }) {
  return (
    <p className="mt-1.5 text-xs leading-5 text-slate-500">{children}</p>
  )
}

const classesBoutonPrimaire =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none'

const classesBoutonSecondaire =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-campus-slate-200 bg-white px-5 text-sm font-semibold text-campus-navy-950 transition-colors hover:border-campus-teal-500 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none'

function ContenuFormulaire({ params }) {
  const { location, navigate } = useRouter()
  const estModification = params?.id !== undefined
  const identifiantBrut = estModification ? String(params.id) : ''
  const idModification =
    estModification && /^\d+$/.test(identifiantBrut)
      ? Number(identifiantBrut)
      : null
  const idValide = !estModification || (idModification !== null && idModification > 0)

  const [etatChargement, setEtatChargement] = useState(
    estModification && idValide ? 'chargement' : estModification ? 'introuvable' : 'pret',
  )
  const [sortieInitiale, setSortieInitiale] = useState(null)
  const [erreurChargement, setErreurChargement] = useState(null)
  const [rechargement, setRechargement] = useState(0)
  const [enCours, setEnCours] = useState(false)
  const [intentionEnCours, setIntentionEnCours] = useState(null)
  const [erreurGlobale, setErreurGlobale] = useState(null)
  const [imageChoisie, setImageChoisie] = useState(null)
  const [imageSupprimee, setImageSupprimee] = useState(false)
  const [apercuImage, setApercuImage] = useState(null)
  const [erreurImage, setErreurImage] = useState(null)
  const inputImageRef = useRef(null)
  const urlApercuRef = useRef(null)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemaSortie),
    defaultValues: VALEURS_VIDES,
    mode: 'onTouched',
  })

  useEffect(() => {
    if (!estModification) {
      return undefined
    }

    if (!idValide) {
      return undefined
    }

    const controleur = new AbortController()
    const charger = async () => {
      setEtatChargement('chargement')
      setErreurChargement(null)
      try {
        const liste = await listerMesSorties({ signal: controleur.signal })
        if (controleur.signal.aborted) {
          return
        }
        const trouvee = (Array.isArray(liste) ? liste : []).find(
          (sortie) => sortie.id === idModification,
        )
        if (!trouvee) {
          setSortieInitiale(null)
          setEtatChargement('introuvable')
          return
        }
        setSortieInitiale(trouvee)
        if (!estModifiable(trouvee)) {
          setEtatChargement('non-modifiable')
          return
        }
        reset(valeursDepuisSortie(trouvee))
        setErreurGlobale(null)
        setEtatChargement('pret')
      } catch (erreurChargementApi) {
        if (
          controleur.signal.aborted ||
          erreurChargementApi?.name === 'AbortError'
        ) {
          return
        }
        setErreurChargement({
          message: extraireMessageProbleme(
            erreurChargementApi,
            'Impossible de charger la sortie à modifier. Veuillez réessayer.',
          ),
          statut: erreurChargementApi?.status ?? null,
        })
        setEtatChargement('erreur')
      }
    }

    charger()
    return () => controleur.abort()
  }, [estModification, idModification, idValide, reset, rechargement])

  const avertissementCreation =
    typeof location.state?.avertissementCreation === 'string'
      ? location.state.avertissementCreation
      : null

  useEffect(() => {
    return () => {
      if (urlApercuRef.current) {
        URL.revokeObjectURL(urlApercuRef.current)
        urlApercuRef.current = null
      }
    }
  }, [])

  const libererApercu = () => {
    if (urlApercuRef.current) {
      URL.revokeObjectURL(urlApercuRef.current)
      urlApercuRef.current = null
    }
  }

  const choisirImage = (evenement) => {
    const fichier = evenement.target.files?.[0]
    setErreurImage(null)
    if (!fichier) {
      return
    }
    if (!TYPES_IMAGE_ACCEPTES.includes(fichier.type)) {
      setErreurImage(
        'Format d’image non pris en charge. Choisissez une image JPEG, PNG ou WebP.',
      )
      evenement.target.value = ''
      return
    }
    if (fichier.size > TAILLE_MAX_IMAGE) {
      setErreurImage('L’image ne doit pas dépasser 5 Mo.')
      evenement.target.value = ''
      return
    }
    libererApercu()
    const url = URL.createObjectURL(fichier)
    urlApercuRef.current = url
    setImageChoisie(fichier)
    setImageSupprimee(false)
    setApercuImage(url)
  }

  const retirerImage = () => {
    libererApercu()
    setImageChoisie(null)
    setApercuImage(null)
    setErreurImage(null)
    if (inputImageRef.current) {
      inputImageRef.current.value = ''
    }
    if (
      !imageChoisie &&
      !imageSupprimee &&
      estModification &&
      sortieInitiale?.imageCouverture
    ) {
      setImageSupprimee(true)
    } else if (imageSupprimee) {
      setImageSupprimee(false)
    }
  }

  const typeSurveille = useWatch({ control, name: 'typeSortie' })
  const titreSurveille = useWatch({ control, name: 'titre' })
  const visuelAutomatique = visuelSortie({
    id: idModification ?? 0,
    typeSortie: typeSurveille,
    titre: titreSurveille,
  })
  const imageExistante =
    estModification && !imageSupprimee
      ? sortieInitiale?.imageCouverture
      : null
  const visuelApercu = apercuImage
    ? { src: apercuImage, alt: 'Aperçu de la nouvelle image de couverture' }
    : imageExistante
      ? visuelSortie(sortieInitiale)
      : visuelAutomatique

  const chargement = enCours || isSubmitting

  const enregistrer = async (donnees, intention) => {
    if (chargement) {
      return
    }
    setEnCours(true)
    setIntentionEnCours(intention)
    setErreurGlobale(null)
    setErreurImage(null)

    try {
      if (estModification) {
        await modifierSortie(idModification, donnees)
        try {
          if (imageChoisie) {
            await televerserImageCouverture(idModification, imageChoisie)
          } else if (imageSupprimee) {
            await supprimerImageCouverture(idModification)
          }
        } catch (erreurImageApi) {
          setErreurImage(messageErreurImage(erreurImageApi))
          setErreurGlobale(
            'Les informations de la sortie ont été enregistrées, mais l’image de couverture n’a pas pu être mise à jour. Corrigez l’image puis enregistrez à nouveau.',
          )
          return
        }
        toast.success('Les modifications ont été enregistrées.')
        navigate('/organisateur/sorties', { replace: true })
        return
      }

      const sortieCreee = await creerSortie(donnees)

      if (imageChoisie) {
        try {
          await televerserImageCouverture(sortieCreee.id, imageChoisie)
        } catch (erreurImageApi) {
          const detail = messageErreurImage(erreurImageApi)
          toast.error(
            'La sortie a été créée, mais l’image n’a pas pu être importée.',
          )
          navigate(`/organisateur/sorties/${sortieCreee.id}/modifier`, {
            replace: true,
            state: {
              avertissementCreation: `La sortie a bien été enregistrée en brouillon, mais l’image de couverture n’a pas pu être importée : ${detail}`,
            },
          })
          return
        }
      }

      if (intention === 'publier') {
        try {
          await publierSortie(sortieCreee.id)
          toast.success(
            imageChoisie
              ? 'La sortie et son image de couverture ont été publiées.'
              : 'La sortie a été créée et publiée.',
          )
          navigate('/organisateur/sorties', { replace: true })
        } catch (erreurPublication) {
          const detail = extraireMessageProbleme(
            erreurPublication,
            'La publication a échoué.',
          )
          navigate(`/organisateur/sorties/${sortieCreee.id}/modifier`, {
            replace: true,
            state: {
              avertissementCreation: `La sortie a bien été enregistrée en brouillon, mais sa publication a échoué : ${detail}`,
            },
          })
        }
        return
      }

      toast.success(
        imageChoisie
          ? 'La sortie et son image de couverture ont été enregistrées en brouillon.'
          : 'La sortie a été enregistrée en brouillon.',
      )
      navigate('/organisateur/sorties', { replace: true })
    } catch (erreurApi) {
      const erreursChamps = extraireErreursChamps(erreurApi)
      const entrees = Object.entries(erreursChamps)
      if (entrees.length > 0) {
        for (const [champ, message] of entrees) {
          setError(champ, { type: 'server', message })
        }
        setErreurGlobale(
          'Certaines informations sont invalides. Vérifiez les champs signalés ci-dessous.',
        )
      } else {
        setErreurGlobale(
          extraireMessageProbleme(
            erreurApi,
            estModification
              ? "Impossible d'enregistrer les modifications. Veuillez réessayer."
              : 'Impossible de créer la sortie. Veuillez réessayer.',
          ),
        )
      }
    } finally {
      setEnCours(false)
      setIntentionEnCours(null)
    }
  }

  const soumettreBrouillon = handleSubmit((donnees) =>
    enregistrer(donnees, 'brouillon'),
  )
  const soumettrePublication = handleSubmit((donnees) =>
    enregistrer(donnees, 'publier'),
  )
  const soumettreModification = handleSubmit((donnees) =>
    enregistrer(donnees, 'modifier'),
  )

  const titrePage = estModification
    ? 'Modifier la sortie'
    : 'Créer une sortie'
  const descriptionPage = estModification
    ? 'Mettez à jour les informations autorisées de votre sortie académique.'
    : 'Renseignez les informations de votre sortie académique.'

  return (
    <div className="flex min-h-svh flex-col bg-campus-slate-50 text-campus-navy-950">
      <AppHeader espace="organisateur" />

      <main className="flex-1 pb-16">
        <div className="mx-auto max-w-4xl px-5 pt-8 sm:px-8 sm:pt-10 lg:px-12">
          <Link
            to="/organisateur/sorties"
            className="inline-flex items-center gap-2 rounded-sm text-xs font-semibold text-campus-teal-700 transition-colors hover:text-campus-navy-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
          >
            <ArrowLeft aria-hidden="true" size={15} />
            Mes sorties
          </Link>

          <div className="mt-4">
            <h1 className="text-[clamp(2rem,4vw,2.85rem)] font-semibold leading-[1.05] tracking-[-0.05em] text-campus-navy-950">
              {titrePage}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-6 text-slate-600">
              {descriptionPage}
            </p>
            {estModification && sortieInitiale ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span>Statut actuel :</span>
                <StatutBadge statut={sortieInitiale.statut} />
              </div>
            ) : null}
          </div>

          {avertissementCreation && etatChargement === 'pret' ? (
            <div className="mt-5">
              <FormAlert variant="info">{avertissementCreation}</FormAlert>
            </div>
          ) : null}

          {etatChargement === 'chargement' ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-6 flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center"
            >
              <LoaderCircle
                aria-hidden="true"
                size={26}
                className="animate-spin text-campus-teal-700 motion-reduce:animate-none"
              />
              <p className="text-sm font-medium text-slate-600">
                Chargement de la sortie…
              </p>
            </div>
          ) : null}

          {etatChargement === 'erreur' ? (
            <div className="mt-6 rounded-2xl border border-campus-slate-200 bg-white p-5 sm:p-6">
              <FormAlert>
                {erreurChargement?.message ||
                  'Impossible de charger la sortie à modifier.'}
              </FormAlert>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRechargement((valeur) => valeur + 1)}
                  className={classesBoutonPrimaire}
                >
                  <RefreshCw aria-hidden="true" size={16} />
                  Réessayer
                </button>
                {erreurChargement?.statut === 401 ? (
                  <Link to="/connexion" className={classesBoutonSecondaire}>
                    Se reconnecter
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}

          {etatChargement === 'introuvable' ? (
            <EtatVide
              className="mt-6"
              icone={AlertCircle}
              titre="Sortie introuvable"
              description="Cette sortie n’existe pas ou ne fait pas partie des sorties que vous êtes autorisé à gérer."
              action={
                <Link to="/organisateur/sorties" className={classesBoutonPrimaire}>
                  Retour à mes sorties
                </Link>
              }
            />
          ) : null}

          {etatChargement === 'non-modifiable' && sortieInitiale ? (
            <div className="mt-6 rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-[0_12px_32px_rgba(16,38,63,0.04)] sm:p-8">
              <StatutBadge statut={sortieInitiale.statut} />
              <h2 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-campus-navy-950">
                Cette sortie ne peut plus être modifiée
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Seules les sorties au statut Brouillon ou Publiée peuvent être
                modifiées. Le statut actuel de « {sortieInitiale.titre} » est{' '}
                <span className="font-semibold text-campus-navy-950">
                  {libelleStatut(sortieInitiale.statut)}
                </span>
                .
              </p>
              <Link
                to="/organisateur/sorties"
                className={`${classesBoutonPrimaire} mt-5`}
              >
                Retour à mes sorties
              </Link>
            </div>
          ) : null}

          {etatChargement === 'pret' ? (
            <form
              onSubmit={
                estModification ? soumettreModification : soumettreBrouillon
              }
              noValidate
              aria-busy={chargement}
              className="mt-5 rounded-2xl border border-campus-slate-200 bg-white p-5 shadow-[0_16px_40px_rgba(16,38,63,0.05)] sm:p-8 lg:p-10"
            >
              {erreurGlobale ? (
                <div className="mb-6">
                  <FormAlert>{erreurGlobale}</FormAlert>
                </div>
              ) : null}

              {estModification && sortieInitiale?.statut === 'Publiee' ? (
                <div className="mb-6">
                  <FormAlert variant="info">
                    Cette sortie est publiée. Vous pouvez modifier ses
                    informations, mais la capacité ne peut pas être inférieure
                    au nombre de réservations actives.
                  </FormAlert>
                </div>
              ) : null}

              <section aria-labelledby="section-informations">
                <h2
                  id="section-informations"
                  className="text-lg font-semibold tracking-[-0.03em] text-campus-navy-950"
                >
                  Informations générales
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-x-5 gap-y-4 border-t border-campus-slate-200 pt-5 sm:grid-cols-2">
                  <FormField
                    id="titre"
                    label="Titre de la sortie"
                    placeholder="Ex : Visite du Port autonome de Cotonou"
                    autoComplete="off"
                    required
                    disabled={chargement}
                    error={errors.titre?.message}
                    {...register('titre')}
                  />
                  <FormField
                    id="typeSortie"
                    label="Type de sortie"
                    placeholder="Ex : Visite d’entreprise"
                    list="types-sortie-suggestions"
                    autoComplete="off"
                    required
                    disabled={chargement}
                    error={errors.typeSortie?.message}
                    {...register('typeSortie')}
                  />
                  <datalist id="types-sortie-suggestions">
                    {SUGGESTIONS_TYPE.map((type) => (
                      <option key={type} value={type} />
                    ))}
                  </datalist>
                  <FormField
                    id="lieu"
                    label="Lieu de la sortie"
                    placeholder="Ex : Port autonome de Cotonou, Bénin"
                    autoComplete="off"
                    required
                    disabled={chargement}
                    error={errors.lieu?.message}
                    className="sm:col-span-2"
                    {...register('lieu')}
                  />
                  <FormTextarea
                    id="description"
                    label="Description détaillée"
                    rows={5}
                    placeholder="Décrivez les objectifs pédagogiques, le programme de la visite et les consignes utiles pour les étudiants…"
                    required
                    disabled={chargement}
                    error={errors.description?.message}
                    className="sm:col-span-2"
                    {...register('description')}
                  />
                </div>
              </section>

              <section aria-labelledby="section-dates" className="mt-9">
                <h2
                  id="section-dates"
                  className="text-lg font-semibold tracking-[-0.03em] text-campus-navy-950"
                >
                  Date et organisation
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-x-5 gap-y-4 border-t border-campus-slate-200 pt-5 sm:grid-cols-2">
                  <FormField
                    id="dateSortie"
                    label="Date de la sortie"
                    type="date"
                    required
                    disabled={chargement}
                    error={errors.dateSortie?.message}
                    {...register('dateSortie')}
                  />
                  <FormField
                    id="heureDebut"
                    label="Heure de début"
                    type="time"
                    required
                    disabled={chargement}
                    error={errors.heureDebut?.message}
                    {...register('heureDebut')}
                  />
                  <div>
                    <FormField
                      id="heureFin"
                      label="Heure de fin (facultatif)"
                      type="time"
                      disabled={chargement}
                      error={errors.heureFin?.message}
                      {...register('heureFin')}
                    />
                    <AideChamp>
                      Laissez vide si l’heure de fin n’est pas connue.
                    </AideChamp>
                  </div>
                  <div>
                    <FormField
                      id="dateLimiteReservation"
                      label="Date limite de réservation"
                      type="date"
                      required
                      disabled={chargement}
                      error={errors.dateLimiteReservation?.message}
                      {...register('dateLimiteReservation')}
                    />
                    <AideChamp>
                      Elle doit être antérieure à la date de la sortie.
                    </AideChamp>
                  </div>
                </div>
              </section>

              <section aria-labelledby="section-participants" className="mt-9">
                <h2
                  id="section-participants"
                  className="text-lg font-semibold tracking-[-0.03em] text-campus-navy-950"
                >
                  Participants
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-x-5 gap-y-4 border-t border-campus-slate-200 pt-5 sm:grid-cols-2">
                  <div>
                    <FormField
                      id="nombrePlaces"
                      label="Nombre total de places"
                      type="number"
                      min={1}
                      max={100000}
                      step={1}
                      inputMode="numeric"
                      placeholder="Ex : 40"
                      required
                      disabled={chargement}
                      error={errors.nombrePlaces?.message}
                      {...register('nombrePlaces')}
                    />
                    <AideChamp>
                      {estModification && sortieInitiale?.statut === 'Publiee'
                        ? 'La capacité ne peut pas être inférieure aux réservations actives.'
                        : 'La capacité totale disponible pour cette sortie.'}
                    </AideChamp>
                  </div>
                  <div>
                    <FormField
                      id="publicConcerne"
                      label="Public concerné"
                      placeholder="Ex : Étudiants GI, GC et GE, niveaux 1 à 3"
                      autoComplete="off"
                      required
                      disabled={chargement}
                      error={errors.publicConcerne?.message}
                      {...register('publicConcerne')}
                    />
                    <AideChamp>
                      Précisez les filières et niveaux concernés.
                    </AideChamp>
                  </div>
                </div>
              </section>

              <section
                aria-labelledby="section-complementaires"
                className="mt-9"
              >
                <h2
                  id="section-complementaires"
                  className="text-lg font-semibold tracking-[-0.03em] text-campus-navy-950"
                >
                  Informations complémentaires
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-x-5 gap-y-5 border-t border-campus-slate-200 pt-5 sm:grid-cols-2">
                  <div>
                    <FormField
                      id="prix"
                      label="Frais de participation (en FCFA)"
                      type="text"
                      inputMode="decimal"
                      placeholder="0"
                      autoComplete="off"
                      disabled={chargement}
                      error={errors.prix?.message}
                      rightAdornment={
                        <span className="pr-2 text-[11px] font-semibold text-slate-500">
                          FCFA
                        </span>
                      }
                      {...register('prix')}
                    />
                    <AideChamp>
                      Laissez 0 si la sortie est entièrement prise en charge.
                    </AideChamp>
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label
                        htmlFor="imageCouverture"
                        className="text-[13px] font-semibold leading-5 text-campus-navy-950"
                      >
                        Image de couverture
                      </label>
                      <span className="text-[11px] font-medium text-slate-500">
                        JPEG, PNG ou WebP · 5 Mo maximum
                      </span>
                    </div>
                    <div className="mt-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
                      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-campus-slate-200 bg-campus-slate-50 px-4 py-6 text-center">
                        <span
                          aria-hidden="true"
                          className="grid size-10 place-items-center rounded-xl border border-campus-slate-200 bg-white text-campus-teal-700"
                        >
                          <ImageIcon size={18} />
                        </span>
                        <p className="mt-3 text-xs font-semibold text-campus-navy-950">
                          {apercuImage
                            ? 'Nouvelle image sélectionnée'
                            : imageExistante
                              ? 'Image actuelle'
                              : imageSupprimee
                                ? 'Image à supprimer'
                                : 'Visuel illustratif automatique'}
                        </p>
                        <p className="mt-1 max-w-xs text-[11px] leading-5 text-slate-500">
                          {apercuImage
                            ? `${imageChoisie?.name ?? 'Image'} — elle sera importée à l’enregistrement.`
                            : imageExistante
                              ? 'Vous pouvez la remplacer ou la supprimer.'
                              : imageSupprimee
                                ? 'L’image de couverture sera supprimée à l’enregistrement.'
                                : 'Ajoutez une image pour illustrer la sortie. Sans image, un visuel est associé automatiquement.'}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                          <input
                            ref={inputImageRef}
                            id="imageCouverture"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={choisirImage}
                            disabled={chargement}
                            className="sr-only"
                          />
                          <label
                            htmlFor="imageCouverture"
                            className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-campus-teal-500 px-3.5 text-xs font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-campus-teal-700 motion-reduce:transition-none ${chargement ? 'pointer-events-none opacity-60' : ''}`}
                          >
                            <ImagePlus aria-hidden="true" size={14} />
                            {imageExistante
                              ? 'Remplacer l’image'
                              : 'Choisir une image'}
                          </label>
                          {apercuImage || imageExistante || imageSupprimee ? (
                            <button
                              type="button"
                              onClick={retirerImage}
                              disabled={chargement}
                              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-campus-slate-200 bg-white px-3.5 text-xs font-semibold text-campus-navy-950 transition-colors hover:border-red-300 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
                            >
                              <Trash2 aria-hidden="true" size={14} />
                              {apercuImage
                                ? 'Retirer la sélection'
                                : imageSupprimee
                                  ? 'Rétablir l’image'
                                  : 'Supprimer l’image'}
                            </button>
                          ) : null}
                        </div>
                        {erreurImage ? (
                          <p
                            role="alert"
                            className="mt-3 max-w-sm text-[11px] font-medium leading-5 text-red-700"
                          >
                            {erreurImage}
                          </p>
                        ) : null}
                      </div>
                      <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-campus-slate-200 bg-campus-slate-100">
                        <img
                          src={visuelApercu.src}
                          alt={visuelApercu.alt}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-2 left-2 inline-flex min-h-7 items-center rounded-full bg-campus-navy-950/85 px-2.5 text-[10px] font-semibold text-white">
                          {apercuImage ? 'Nouvelle image' : 'Aperçu'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <div className="mt-9 flex flex-col-reverse gap-3 border-t border-campus-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  to="/organisateur/sorties"
                  onClick={(event) => {
                    if (chargement) {
                      event.preventDefault()
                    }
                  }}
                  aria-disabled={chargement ? 'true' : undefined}
                  className={`${classesBoutonSecondaire} w-fit border-transparent ${chargement ? 'pointer-events-none opacity-50' : ''}`}
                >
                  Annuler
                </Link>

                {estModification ? (
                  <button
                    type="submit"
                    disabled={chargement}
                    aria-busy={chargement}
                    className={classesBoutonPrimaire}
                  >
                    {chargement ? (
                      <LoaderCircle
                        aria-hidden="true"
                        size={16}
                        className="animate-spin motion-reduce:animate-none"
                      />
                    ) : null}
                    {chargement
                      ? 'Enregistrement…'
                      : 'Enregistrer les modifications'}
                  </button>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      type="submit"
                      disabled={chargement}
                      aria-busy={intentionEnCours === 'brouillon'}
                      className={classesBoutonSecondaire}
                    >
                      {intentionEnCours === 'brouillon' ? (
                        <LoaderCircle
                          aria-hidden="true"
                          size={16}
                          className="animate-spin motion-reduce:animate-none"
                        />
                      ) : null}
                      {intentionEnCours === 'brouillon'
                        ? 'Enregistrement…'
                        : 'Enregistrer en brouillon'}
                    </button>
                    <button
                      type="button"
                      onClick={soumettrePublication}
                      disabled={chargement}
                      aria-busy={intentionEnCours === 'publier'}
                      className={classesBoutonPrimaire}
                    >
                      {intentionEnCours === 'publier' ? (
                        <LoaderCircle
                          aria-hidden="true"
                          size={16}
                          className="animate-spin motion-reduce:animate-none"
                        />
                      ) : null}
                      {intentionEnCours === 'publier'
                        ? 'Publication…'
                        : 'Publier la sortie'}
                      {intentionEnCours !== 'publier' ? (
                        <ArrowRight aria-hidden="true" size={16} />
                      ) : null}
                    </button>
                  </div>
                )}
              </div>
            </form>
          ) : null}
        </div>
      </main>

      <AppFooter espace="organisateur" />
    </div>
  )
}

export default function SortieFormPage({ params }) {
  return (
    <ProtectedRoute roleAttendu={ROLE_ORGANISATEUR}>
      <ContenuFormulaire params={params} />
    </ProtectedRoute>
  )
}
