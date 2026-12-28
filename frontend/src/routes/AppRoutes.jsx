import ConnexionPage from '@/pages/auth/ConnexionPage.jsx'
import InscriptionPage from '@/pages/auth/InscriptionPage.jsx'
import EspaceOrganisateurPage from '@/pages/organizer/EspaceOrganisateurPage.jsx'
import MesSortiesPage from '@/pages/organizer/MesSortiesPage.jsx'
import SortieFormPage from '@/pages/organizer/SortieFormPage.jsx'
import NotFoundPage from '@/pages/public/NotFoundPage.jsx'
import HomePage from '@/pages/public/HomePage.jsx'
import DetailSortiePage from '@/pages/student/DetailSortiePage.jsx'
import EspaceEtudiantPage from '@/pages/student/EspaceEtudiantPage.jsx'
import SortiesPubliquesPage from '@/pages/student/SortiesPubliquesPage.jsx'
import { useRouter } from '@/routes/routerContext.js'

const routes = [
  { chemin: '/', composant: HomePage },
  { chemin: '/inscription', composant: InscriptionPage },
  { chemin: '/connexion', composant: ConnexionPage },
  { chemin: '/etudiant', composant: EspaceEtudiantPage },
  { chemin: '/organisateur', composant: EspaceOrganisateurPage },
  { chemin: '/sorties', composant: SortiesPubliquesPage },
  { chemin: '/sorties/:id', composant: DetailSortiePage },
  { chemin: '/organisateur/sorties', composant: MesSortiesPage },
  { chemin: '/organisateur/sorties/nouvelle', composant: SortieFormPage },
  { chemin: '/organisateur/sorties/:id/modifier', composant: SortieFormPage },
]

function decoderSegment(segment) {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

function correspondre(chemin, modele) {
  const segmentsChemin = chemin.split('/').filter(Boolean)
  const segmentsModele = modele.split('/').filter(Boolean)

  if (segmentsChemin.length !== segmentsModele.length) {
    return null
  }

  const params = {}
  for (let index = 0; index < segmentsModele.length; index += 1) {
    const segmentModele = segmentsModele[index]
    const segmentChemin = segmentsChemin[index]

    if (segmentModele.startsWith(':')) {
      params[segmentModele.slice(1)] = decoderSegment(segmentChemin)
    } else if (segmentModele !== segmentChemin) {
      return null
    }
  }

  return params
}

export default function AppRoutes() {
  const { location } = useRouter()
  const chemin = location.pathname.replace(/\/+$/, '') || '/'

  for (const route of routes) {
    const params = correspondre(chemin, route.chemin)
    if (params !== null) {
      const Page = route.composant
      return <Page key={chemin} params={params} />
    }
  }

  return <NotFoundPage />
}
