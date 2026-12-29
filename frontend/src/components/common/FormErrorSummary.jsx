const labels = {
  nom: 'Nom',
  prenom: 'Prénom',
  matricule: 'Matricule',
  email: 'Adresse e-mail',
  filiere: 'Filière',
  niveau: 'Niveau',
  motdepasse: 'Mot de passe',
  confirmation: 'Confirmation du mot de passe',
  titre: 'Titre',
  description: 'Description',
  typesortie: 'Type de sortie',
  lieu: 'Lieu',
  datesortie: 'Date de départ',
  heuredebut: 'Heure de départ',
  heurefin: 'Heure de retour',
  dateretour: 'Date de retour',
  datelimitereservation: 'Date limite de réservation',
  nombreplaces: 'Nombre de places',
  publicconcerne: 'Public concerné',
  prix: 'Frais de participation',
  image: 'Image',
}

function labelFor(name) {
  const key = String(name).replace(/^\$\./, '').replace(/^\w+\./, '').toLowerCase()
  return labels[key] ?? 'Champ'
}

export default function FormErrorSummary({ errors }) {
  const entries = Object.entries(errors ?? {}).flatMap(([name, messages]) =>
    (Array.isArray(messages) ? messages : [messages])
      .filter(Boolean)
      .map((message) => ({ name, message })),
  )
  if (entries.length === 0) return null

  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <p className="font-semibold">Vérifiez les champs suivants :</p>
      <ul className="mt-2 list-inside list-disc space-y-1">
        {entries.map((entry, index) => <li key={`${entry.name}-${index}`}><strong>{labelFor(entry.name)} :</strong> {entry.message}</li>)}
      </ul>
    </div>
  )
}
