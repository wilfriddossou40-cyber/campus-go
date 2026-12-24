using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class ProtectionRoutesAutorisationsTests : IDisposable
{
    private const string EndpointInscription = "/api/etudiants/inscription";
    private const string EndpointConnexion = "/api/auth/connexion";
    private const string EndpointDeconnexion = "/api/auth/deconnexion";
    private const string EndpointMoi = "/api/auth/moi";
    private const string EndpointSorties = "/api/sorties";
    private const string EndpointMesSorties = "/api/sorties/mes-sorties";
    private const string MotDePasse = "MotDePasse123!";

    private readonly CampusGoApiFactory _factory = new();
    private readonly List<HttpClient> _clients = [];

    public void Dispose()
    {
        foreach (var client in _clients)
        {
            client.Dispose();
        }

        _factory.Dispose();
    }

    private HttpClient CreerClient(bool handleCookies = true)
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = handleCookies });
        _clients.Add(client);
        return client;
    }

    private async Task<Utilisateur> CreerUtilisateurAsync(RoleUtilisateur role, string email, string matricule)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();

        var utilisateur = new Utilisateur
        {
            Nom = "Nom",
            Prenom = "Prenom",
            Matricule = matricule,
            Email = email,
            Filiere = "Informatique",
            Niveau = "L3",
            Role = role,
            DateCreation = DateTime.UtcNow
        };
        utilisateur.MotDePasseHash = passwordHasher.HashPassword(utilisateur, MotDePasse);

        db.Utilisateurs.Add(utilisateur);
        await db.SaveChangesAsync();
        return utilisateur;
    }

    private async Task<HttpClient> ConnecterAsync(string identifiant)
    {
        var client = CreerClient();
        var response = await client.PostAsJsonAsync(EndpointConnexion, new { identifiant, motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    private async Task<(Utilisateur Organisateur, HttpClient Client)> OrganisateurConnecteAsync(
        string email, string matricule)
    {
        var organisateur = await CreerUtilisateurAsync(RoleUtilisateur.Organisateur, email, matricule);
        var client = await ConnecterAsync(email);
        return (organisateur, client);
    }

    private async Task<HttpClient> InscrireEtConnecterEtudiantAsync()
    {
        var client = CreerClient();
        var inscription = await client.PostAsJsonAsync(EndpointInscription, new
        {
            nom = "Dupont",
            prenom = "Jean",
            matricule = "ETU-2026-010",
            email = "etudiant@example.com",
            filiere = "Informatique",
            niveau = "L3",
            motDePasse = MotDePasse
        });
        Assert.Equal(HttpStatusCode.Created, inscription.StatusCode);

        var connexion = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = "etudiant@example.com", motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
        return client;
    }

    private static Dictionary<string, object?> RequeteSortie(string titre = "Randonnée au parc") => new()
    {
        ["titre"] = titre,
        ["description"] = "Une sortie détente",
        ["typeSortie"] = "Randonnée",
        ["lieu"] = "Parc national",
        ["dateSortie"] = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(10), DateTimeKind.Utc),
        ["heureDebut"] = new TimeOnly(9, 0),
        ["heureFin"] = new TimeOnly(17, 0),
        ["nombrePlaces"] = 30,
        ["publicConcerne"] = "Étudiants",
        ["prix"] = 2500m,
        ["dateLimiteReservation"] = DateTime.UtcNow.AddDays(5)
    };

    private static async Task<int> CreerSortieAsync(HttpClient organisateur, string titre = "Randonnée au parc")
    {
        var response = await organisateur.PostAsJsonAsync(EndpointSorties, RequeteSortie(titre));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.GetProperty("id").GetInt32();
    }

    private async Task<Sortie?> LireSortieAsync(int id)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Sorties.AsNoTracking().SingleOrDefaultAsync(sortie => sortie.Id == id);
    }

    [Fact]
    public async Task RoutesPrivees_SansAuthentification_Retournent401SansRedirection()
    {
        var client = CreerClient();

        var reponses = new[]
        {
            await client.GetAsync(EndpointMoi),
            await client.GetAsync(EndpointMesSorties),
            await client.PostAsJsonAsync(EndpointSorties, RequeteSortie()),
            await client.PutAsJsonAsync($"{EndpointSorties}/1", RequeteSortie()),
            await client.DeleteAsync($"{EndpointSorties}/1")
        };

        foreach (var response in reponses)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
            Assert.False(response.Headers.Contains("Location"));
        }
    }

    [Fact]
    public async Task RoutesPubliques_SansAuthentification_RestentAccessibles()
    {
        var client = CreerClient();

        var accueil = await client.GetAsync("/weatherforecast");
        Assert.Equal(HttpStatusCode.OK, accueil.StatusCode);

        var inscription = await client.PostAsJsonAsync(EndpointInscription, new
        {
            nom = "Dupont",
            prenom = "Jean",
            matricule = "ETU-2026-011",
            email = "public@example.com",
            filiere = "Informatique",
            niveau = "L3",
            motDePasse = MotDePasse
        });
        Assert.Equal(HttpStatusCode.Created, inscription.StatusCode);

        var connexion = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = "public@example.com", motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
    }

    [Fact]
    public async Task AuthentificationInvalide_EstRefusee()
    {
        var client = CreerClient(handleCookies: false);
        using var requete = new HttpRequestMessage(HttpMethod.Get, EndpointMesSorties);
        requete.Headers.Add("Cookie", "CampusGo.Auth=cookie-invalide-ou-falsifie");

        var response = await client.SendAsync(requete);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Etudiant_RouteAutorisee_RetourneSonPropreProfilSansAccesAUnAutre()
    {
        var etudiant = await InscrireEtConnecterEtudiantAsync();
        var autre = await CreerUtilisateurAsync(RoleUtilisateur.Organisateur, "autre@example.com", "ORG-2026-099");

        var response = await etudiant.GetAsync($"{EndpointMoi}?id={autre.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var racine = document.RootElement;
        Assert.Equal("etudiant@example.com", racine.GetProperty("email").GetString());
        Assert.Equal("Etudiant", racine.GetProperty("role").GetString());
        Assert.NotEqual(autre.Id, racine.GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task Etudiant_RoutesOrganisateur_Retourne403SansRedirection()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var etudiant = await InscrireEtConnecterEtudiantAsync();

        var reponses = new[]
        {
            await etudiant.PostAsJsonAsync(EndpointSorties, RequeteSortie()),
            await etudiant.GetAsync(EndpointMesSorties),
            await etudiant.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", RequeteSortie("Titre modifié")),
            await etudiant.DeleteAsync($"{EndpointSorties}/{sortieId}")
        };

        foreach (var response in reponses)
        {
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
            Assert.False(response.Headers.Contains("Location"));
        }

        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal("Randonnée au parc", sortie.Titre);
    }

    [Fact]
    public async Task Organisateur_MesSorties_RetourneUniquementSesPropresSorties()
    {
        var (organisateurA, clientA) = await OrganisateurConnecteAsync("org.a@example.com", "ORG-2026-001");
        var (_, clientB) = await OrganisateurConnecteAsync("org.b@example.com", "ORG-2026-002");
        await CreerSortieAsync(clientA, "Sortie A1");
        await CreerSortieAsync(clientA, "Sortie A2");
        await CreerSortieAsync(clientB, "Sortie B1");

        var response = await clientA.GetAsync(EndpointMesSorties);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var sorties = document.RootElement.EnumerateArray().ToList();
        Assert.Equal(2, sorties.Count);
        Assert.All(sorties, sortie =>
            Assert.Equal(organisateurA.Id, sortie.GetProperty("organisateurId").GetInt32()));
        Assert.Equal(
            new[] { "Sortie A1", "Sortie A2" },
            sorties.Select(sortie => sortie.GetProperty("titre").GetString()!).Order().ToArray());
    }

    [Fact]
    public async Task Organisateur_PeutModifierEtSupprimerSaPropreSortie()
    {
        var (organisateur, client) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(client);

        var modification = await client.PutAsJsonAsync(
            $"{EndpointSorties}/{sortieId}", RequeteSortie("Randonnée modifiée"));

        Assert.Equal(HttpStatusCode.OK, modification.StatusCode);
        using (var document = JsonDocument.Parse(await modification.Content.ReadAsStringAsync()))
        {
            Assert.Equal("Randonnée modifiée", document.RootElement.GetProperty("titre").GetString());
            Assert.Equal(organisateur.Id, document.RootElement.GetProperty("organisateurId").GetInt32());
            Assert.Equal("Brouillon", document.RootElement.GetProperty("statut").GetString());
        }

        var suppression = await client.DeleteAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.NoContent, suppression.StatusCode);
        Assert.Null(await LireSortieAsync(sortieId));
        Assert.Equal(
            HttpStatusCode.NotFound,
            (await client.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", RequeteSortie())).StatusCode);
        Assert.Equal(
            HttpStatusCode.NotFound,
            (await client.DeleteAsync($"{EndpointSorties}/{sortieId}")).StatusCode);
    }

    [Fact]
    public async Task Organisateur_NePeutPasModifierNiSupprimerLaSortieDUnAutreOrganisateur()
    {
        var (_, clientA) = await OrganisateurConnecteAsync("org.a@example.com", "ORG-2026-001");
        var (_, clientB) = await OrganisateurConnecteAsync("org.b@example.com", "ORG-2026-002");
        var sortieA = await CreerSortieAsync(clientA, "Sortie de A");

        var modification = await clientB.PutAsJsonAsync(
            $"{EndpointSorties}/{sortieA}", RequeteSortie("Titre piraté"));
        var suppression = await clientB.DeleteAsync($"{EndpointSorties}/{sortieA}");

        Assert.Equal(HttpStatusCode.Forbidden, modification.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, suppression.StatusCode);

        var sortie = await LireSortieAsync(sortieA);
        Assert.NotNull(sortie);
        Assert.Equal("Sortie de A", sortie.Titre);

        var mesSorties = await clientB.GetAsync(EndpointMesSorties);
        Assert.Equal(HttpStatusCode.OK, mesSorties.StatusCode);
        using var document = JsonDocument.Parse(await mesSorties.Content.ReadAsStringAsync());
        Assert.Empty(document.RootElement.EnumerateArray());
    }

    [Theory]
    [InlineData("titre", "   ")]
    [InlineData("lieu", "")]
    [InlineData("nombrePlaces", 0)]
    [InlineData("prix", -1)]
    public async Task CreationSortie_ChampsInvalides_Retourne400(string champ, object valeur)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        var requete = RequeteSortie();
        requete[champ] = valeur;

        var response = await organisateur.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Sorties);
    }

    [Fact]
    public async Task CreationSortie_DatesManquantes_Retourne400()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        var requete = RequeteSortie();
        requete.Remove("dateSortie");
        requete.Remove("dateLimiteReservation");

        var response = await organisateur.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreationSortie_DatesIncoherentes_Retourne400()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        var requete = RequeteSortie();
        requete["dateRetour"] = DateTime.UtcNow.AddDays(9);

        var response = await organisateur.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ModificationSortie_AvecAncienneRequete_ConserveLesNouveauxChampsOptionnels()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        var requete = RequeteSortie();
        requete["type"] = "Pédagogique";
        requete["publicConcerne"] = "Informatique";
        requete["dateRetour"] = DateTime.UtcNow.AddDays(11);
        var creation = await organisateur.PostAsJsonAsync(EndpointSorties, requete);
        Assert.Equal(HttpStatusCode.Created, creation.StatusCode);
        using var document = JsonDocument.Parse(await creation.Content.ReadAsStringAsync());
        var sortieId = document.RootElement.GetProperty("id").GetInt32();

        var modification = await organisateur.PutAsJsonAsync(
            $"{EndpointSorties}/{sortieId}", RequeteSortie("Sortie modifiée"));

        Assert.Equal(HttpStatusCode.OK, modification.StatusCode);
        using var updatedDocument = JsonDocument.Parse(await modification.Content.ReadAsStringAsync());
        Assert.Equal("Pédagogique", updatedDocument.RootElement.GetProperty("type").GetString());
        Assert.Equal("Informatique", updatedDocument.RootElement.GetProperty("publicConcerne").GetString());
        Assert.Equal(
            DateTimeKind.Utc,
            updatedDocument.RootElement.GetProperty("dateRetour").GetDateTime().Kind);
    }

    [Fact]
    public async Task ModificationSortie_RefuseUnDepartApresLeRetourExistant()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        var requete = RequeteSortie();
        requete["dateRetour"] = DateTime.UtcNow.AddDays(11);
        var creation = await organisateur.PostAsJsonAsync(EndpointSorties, requete);
        Assert.Equal(HttpStatusCode.Created, creation.StatusCode);
        using var document = JsonDocument.Parse(await creation.Content.ReadAsStringAsync());
        var sortieId = document.RootElement.GetProperty("id").GetInt32();

        var modification = RequeteSortie();
        modification["dateSortie"] = DateTime.UtcNow.AddDays(12);
        var response = await organisateur.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", modification);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreationSortie_IgnoreOrganisateurEtStatutFournisParLeClient()
    {
        var (organisateurA, clientA) = await OrganisateurConnecteAsync("org.a@example.com", "ORG-2026-001");
        var (organisateurB, _) = await OrganisateurConnecteAsync("org.b@example.com", "ORG-2026-002");
        var requete = RequeteSortie();
        requete["organisateurId"] = organisateurB.Id;
        requete["statut"] = "Publiee";

        var response = await clientA.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var racine = document.RootElement;
        Assert.Equal(organisateurA.Id, racine.GetProperty("organisateurId").GetInt32());
        Assert.Equal("Brouillon", racine.GetProperty("statut").GetString());

        var sortie = await LireSortieAsync(racine.GetProperty("id").GetInt32());
        Assert.NotNull(sortie);
        Assert.Equal(organisateurA.Id, sortie.OrganisateurId);
        Assert.Equal(StatutSortie.Brouillon, sortie.Statut);
    }

    [Fact]
    public async Task Etudiant_NePeutPasSObtenirLeRoleOrganisateurParUneRequete()
    {
        var etudiant = CreerClient();
        var inscription = await etudiant.PostAsJsonAsync(EndpointInscription, new Dictionary<string, object?>
        {
            ["nom"] = "Dupont",
            ["prenom"] = "Jean",
            ["matricule"] = "ETU-2026-012",
            ["email"] = "etudiant@example.com",
            ["filiere"] = "Informatique",
            ["niveau"] = "L3",
            ["motDePasse"] = MotDePasse,
            ["role"] = "Organisateur"
        });
        Assert.Equal(HttpStatusCode.Created, inscription.StatusCode);

        var connexion = await etudiant.PostAsJsonAsync(EndpointConnexion, new Dictionary<string, object?>
        {
            ["identifiant"] = "etudiant@example.com",
            ["motDePasse"] = MotDePasse,
            ["role"] = "Organisateur"
        });
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
        using (var document = JsonDocument.Parse(await connexion.Content.ReadAsStringAsync()))
        {
            Assert.Equal("Etudiant", document.RootElement.GetProperty("role").GetString());
        }

        Assert.Equal(
            HttpStatusCode.Forbidden,
            (await etudiant.PostAsJsonAsync(EndpointSorties, RequeteSortie())).StatusCode);

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var utilisateur = await db.Utilisateurs.SingleAsync(u => u.Email == "etudiant@example.com");
        Assert.Equal(RoleUtilisateur.Etudiant, utilisateur.Role);
    }

    [Fact]
    public async Task RoleModifieEnBase_EstRevalideALaRequeteSuivante()
    {
        var (organisateur, client) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(EndpointMesSorties)).StatusCode);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
            var utilisateur = await db.Utilisateurs.SingleAsync(u => u.Id == organisateur.Id);
            utilisateur.Role = RoleUtilisateur.Etudiant;
            await db.SaveChangesAsync();
        }

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(EndpointMesSorties)).StatusCode);

        var reconnexion = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = "organisateur@example.com", motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, reconnexion.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync(EndpointMesSorties)).StatusCode);
    }

    [Fact]
    public async Task Deconnexion_RefuseEnsuiteLesRoutesOrganisateur()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync("organisateur@example.com", "ORG-2026-001");
        Assert.Equal(HttpStatusCode.OK, (await organisateur.GetAsync(EndpointMesSorties)).StatusCode);

        var deconnexion = await organisateur.PostAsync(EndpointDeconnexion, null);
        Assert.Equal(HttpStatusCode.NoContent, deconnexion.StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await organisateur.GetAsync(EndpointMesSorties)).StatusCode);
    }

    [Fact]
    public void Roles_Projet_NeContientQueLesDeuxRolesExistants()
    {
        // Le projet ne définit aucun rôle Administrateur ni route d'administration :
        // on vérifie qu'aucun rôle supplémentaire n'a été inventé.
        Assert.Equal(new[] { "Etudiant", "Organisateur" }, Enum.GetNames<RoleUtilisateur>());
    }
}
