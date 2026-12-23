import portVisitImage from '../../../../maquette/public/image_2.png'
import ouidahVisitImage from '../../../../maquette/public/image_3.png'
import conferenceImage from '../../../../maquette/public/image_4.png'

export const homeDemoOutings = [
  {
    slug: 'visite-port-cotonou',
    category: 'Visite académique',
    title: 'Découverte du Port autonome de Cotonou',
    description:
      'Observer les infrastructures portuaires et comprendre les métiers de la logistique.',
    date: '2027-01-14',
    destination: 'Cotonou',
    image: portVisitImage,
    imageAlt:
      'Étudiants en équipements de sécurité découvrant les installations d’un port.',
  },
  {
    slug: 'voyage-etude-ouidah',
    category: 'Voyage d’étude',
    title: 'Sur le terrain à Ouidah',
    description:
      'Une journée de découverte pour relier les enseignements aux réalités du territoire.',
    date: '2027-02-22',
    destination: 'Ouidah',
    image: ouidahVisitImage,
    imageAlt:
      'Étudiants parcourant une rue de Ouidah bordée de maisons et de palmiers.',
  },
  {
    slug: 'conference-cybersecurite',
    category: 'Conférence',
    title: 'Les enjeux de la cybersécurité au Bénin',
    description:
      'Échanger avec des intervenants autour des défis numériques et des métiers du secteur.',
    date: '2027-03-06',
    destination: 'Campus ISGG',
    image: conferenceImage,
    imageAlt:
      'Une intervenante s’adresse à des étudiants pendant une conférence en amphithéâtre.',
  },
]
