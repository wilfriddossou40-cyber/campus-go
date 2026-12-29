# CAMPUS GO
# CAMPUS GO

## Présentation

CAMPUS GO est une plateforme de gestion et de réservation de sorties universitaires.

Elle permet aux organisateurs de proposer des sorties et aux étudiants de réserver leurs places.

Le projet utilise React pour l'interface, ASP.NET Core pour le backend et PostgreSQL pour la base de données.

**Le projet est actuellement en développement.**

## Technologies utilisées

- Frontend : React et Vite
- Backend : C# et ASP.NET Core
- Base de données : PostgreSQL
- Accès aux données : Entity Framework Core
- Tests : xUnit

## Structure du projet

```text
campus-go/
├── backend/
│   ├── CampusGo.API/
│   └── CampusGo.Tests/
├── frontend/
├── docs/
├── maquettes/
├── CAMPUS-GO.slnx
├── dotnet-tools.json
└── README.md
```

## Installation

### 1. Prérequis

Installer :
- Git
- .NET SDK 11
- Node.js et npm
- PostgreSQL

### 2. Récupérer le projet

```powershell
git clone https://github.com/wilfriddossou40-cyber/campus-go.git
cd campus-go
```

### 3. Préparer le backend

```powershell
dotnet restore
dotnet tool restore
```

Créer une base PostgreSQL nommée `CampusGoDb`, puis configurer sa connexion locale avec User Secrets.

```powershell
dotnet user-secrets set "ConnectionStrings:CampusGoConnection" "Host=localhost;Port=5432;Database=CampusGoDb;Username=postgres;Password=VOTRE_MOT_DE_PASSE" --project backend\CampusGo.API\CampusGo.API.csproj
dotnet user-secrets set "FedaPay:FrontendBaseUrl" "http://localhost:5173" --project backend\CampusGo.API\CampusGo.API.csproj
```

Appliquer les migrations :

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"
dotnet ef database update --project backend\CampusGo.API\CampusGo.API.csproj
```

### 4. Lancer le backend

```powershell
dotnet run --project backend\CampusGo.API\CampusGo.API.csproj
```

### 5. Lancer le frontend

Dans un autre terminal :

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.development.local
npm run dev
```

Pour un déploiement, configurez `FedaPay__FrontendBaseUrl` avec l’adresse HTTPS publique du frontend. L’API refuse une adresse locale en dehors du développement.

## Tests

Pour exécuter les tests backend :

```powershell
dotnet test
```

## Organisation du travail

Chaque membre doit :

1. Travailler sur une issue qui lui est attribuée.
2. Créer sa propre branche à partir de `main`.
3. Développer et tester sa fonctionnalité.
4. Enregistrer ses changements avec des commits.
5. Envoyer sa branche sur GitHub.
6. Ouvrir une Pull Request vers `main`.

Les modifications sont vérifiées avant leur fusion dans `main`.

**Important :** ne jamais envoyer de mot de passe ou de secret sur GitHub.

## Création d'un compte organisateur en développement

L'inscription publique crée uniquement des comptes étudiants. Un membre de l'équipe provisionne les comptes organisateurs en environnement de développement. Configurez la base PostgreSQL et appliquez les migrations, puis lancez la commande depuis un terminal interactif :

```powershell
dotnet ef database update --project backend\CampusGo.API\CampusGo.API.csproj
dotnet run --project backend\CampusGo.API\CampusGo.API.csproj -- --creer-organisateur
```

La commande demande le nom, le prénom, le matricule, l'email, la filière, le niveau et un mot de passe confirmé. Le mot de passe est masqué pendant la saisie. Elle est disponible uniquement en environnement `Development`. L'organisateur se connecte sur `/connexion` et accède à `/organisateur`.

## FedaPay Sandbox

Les sorties payantes créent une réservation en attente, puis redirigent l'étudiant vers la page de paiement FedaPay. La réservation passe à Confirmée uniquement après vérification du statut de transaction par l'API. Le backend utilise le serveur Sandbox par défaut. Configurez la clé API secrète de test avec .NET User Secrets depuis la racine du dépôt :

```powershell
dotnet user-secrets set "FedaPay:SecretKey" "sk_sandbox_VOTRE_CLE_DE_TEST" --project backend\CampusGo.API\CampusGo.API.csproj
dotnet user-secrets set "FedaPay:BaseUrl" "https://sandbox-api.fedapay.com" --project backend\CampusGo.API\CampusGo.API.csproj
```

Ne placez jamais la clé dans le frontend, `appsettings.json` ou Git. Après configuration, redémarrez l'API. Les clés Sandbox ne fonctionnent qu'avec l'API Sandbox et les transactions de test ne déplacent pas d'argent réel.
