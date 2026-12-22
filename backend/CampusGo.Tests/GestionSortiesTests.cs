using System.Globalization;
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

public sealed class GestionSortiesTests : IDisposable
{
    private const string EndpointConnexion = "/api/auth/connexion";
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

    private HttpClient CreerClient()
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        _clients.Add(client);
        return client;
    }

    private async Task<Utilisateur> CreerUtilisateurAsync(
        RoleUtilisateur role, string email, string matricule)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();

        var utilisateur = new Utilisateur
        {
            Nom = "Nom",
            Prenom = "Prenom",
            Matricule = matricule,
            Email = email.ToLowerInvariant(),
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

    private async Task<(Utilisateur Utilisateur, HttpClient Client)> ConnecterAsync(
        RoleUtilisateur role, string email, string matricule)
    {
        var utilisateur = await CreerUtilisateurAsync(role, email, matricule);
        var client = CreerClient();
        var response = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = email, motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (utilisateur, client);
    }

    private Task<(Utilisateur Organisateur, HttpClient Client)> OrganisateurConnecteAsync(
        string email = "organisateur@example.com", string matricule = "ORG-2026-001") =>
        ConnecterAsync(RoleUtilisateur.Organisateur, email, matricule);

    private Task<(Utilisateur Etudiant, HttpClient Client)> EtudiantConnecteAsync(
        string email = "etudiant@example.com", string matricule = "ETU-2026-001") =>
        ConnecterAsync(RoleUtilisateur.Etudiant, email, matricule);

    private static Dictionary<string, object?> RequeteSortie(string titre = "Randonnée au parc")
    {
        var dateSortie = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(10), DateTimeKind.Utc);
        return new()
        {
            ["titre"] = titre,
            ["description"] = "Une sortie détente",
            ["typeSortie"] = "Randonnée",
            ["lieu"] = "Parc national",
            ["dateSortie"] = dateSortie,
            ["heureDebut"] = new TimeOnly(9, 0),
            ["heureFin"] = new TimeOnly(17, 0),
            ["nombrePlaces"] = 30,
            ["publicConcerne"] = "Étudiants",
            ["prix"] = 2500m,
            ["dateLimiteReservation"] = DateTime.UtcNow.AddDays(5)
        };
    }

    private static async Task<JsonElement> LireJsonAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.Clone();
    }

    private static async Task<int> CreerSortieAsync(HttpClient organisateur, string titre = "Randonnée au parc")
    {
        var response = await organisateur.PostAsJsonAsync(EndpointSorties, RequeteSortie(titre));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await LireJsonAsync(response)).GetProperty("id").GetInt32();
    }

    private async Task<Sortie?> LireSortieAsync(int id)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Sorties.AsNoTracking().SingleOrDefaultAsync(sortie => sortie.Id == id);
    }

    private async Task ModifierSortieEnBaseAsync(int id, Action<Sortie> modifier)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var sortie = await db.Sorties.SingleAsync(s => s.Id == id);
        modifier(sortie);
        await db.SaveChangesAsync();
    }

    private async Task<int> AjouterReservationAsync(int sortieId, int etudiantId, StatutReservation statut)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var reservation = new Reservation
        {
            CodeReservation = Guid.NewGuid().ToString("N"),
            SortieId = sortieId,
            EtudiantId = etudiantId,
            Statut = statut,
            DateReservation = DateTime.UtcNow
        };
        db.Reservations.Add(reservation);
        await db.SaveChangesAsync();
        return reservation.Id;
    }

    private async Task<int> AjouterPaiementAsync(int reservationId, decimal montant, StatutPaiement statut)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var paiement = new Paiement
        {
            ReservationId = reservationId,
            Montant = montant,
            Statut = statut,
            DateCreation = DateTime.UtcNow,
            DateConfirmation = statut == StatutPaiement.Reussi ? DateTime.UtcNow : null
        };
        db.Paiements.Add(paiement);
        await db.SaveChangesAsync();
        return paiement.Id;
    }

    private async Task<List<Reservation>> LireReservationsAsync(int sortieId)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Reservations.AsNoTracking()
            .Where(reservation => reservation.SortieId == sortieId)
            .OrderBy(reservation => reservation.Id)
            .ToListAsync();
    }

    private async Task<Paiement?> LirePaiementAsync(int id)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Paiements.AsNoTracking().SingleOrDefaultAsync(paiement => paiement.Id == id);
    }

    [Fact]
    public async Task Creation_ParOrganisateurAuthentifie_Retourne201AvecBrouillonEtProprietaireAuthentifie()
    {
        var (organisateur, client) = await OrganisateurConnecteAsync();
        var (autreOrganisateur, _) = await OrganisateurConnecteAsync("autre@example.com", "ORG-2026-002");

        var requete = RequeteSortie();
        requete["organisateurId"] = autreOrganisateur.Id;
        requete["statut"] = "Complete";
        requete["dateCreation"] = new DateTime(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        requete["dateModification"] = DateTime.UtcNow;

        var response = await client.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var corps = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("motDePasseHash", corps, StringComparison.OrdinalIgnoreCase);
        using var document = JsonDocument.Parse(corps);
        var racine = document.RootElement;
        var id = racine.GetProperty("id").GetInt32();
        Assert.True(id > 0);
        Assert.Equal("Randonnée au parc", racine.GetProperty("titre").GetString());
        Assert.Equal("Une sortie détente", racine.GetProperty("description").GetString());
        Assert.Equal("Randonnée", racine.GetProperty("typeSortie").GetString());
        Assert.Equal("Parc national", racine.GetProperty("lieu").GetString());
        Assert.Equal(
            new TimeOnly(9, 0),
            TimeOnly.Parse(racine.GetProperty("heureDebut").GetString()!, CultureInfo.InvariantCulture));
        Assert.Equal(
            new TimeOnly(17, 0),
            TimeOnly.Parse(racine.GetProperty("heureFin").GetString()!, CultureInfo.InvariantCulture));
        Assert.Equal(30, racine.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal("Étudiants", racine.GetProperty("publicConcerne").GetString());
        Assert.Equal(2500m, racine.GetProperty("prix").GetDecimal());
        Assert.Equal("Brouillon", racine.GetProperty("statut").GetString());
        Assert.Equal(organisateur.Id, racine.GetProperty("organisateurId").GetInt32());
        Assert.True(racine.GetProperty("dateCreation").GetDateTime() > DateTime.UtcNow.AddMinutes(-5));
        Assert.Equal(JsonValueKind.Null, racine.GetProperty("dateModification").ValueKind);

        var sortie = await LireSortieAsync(id);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Brouillon, sortie.Statut);
        Assert.Equal(organisateur.Id, sortie.OrganisateurId);
        Assert.Equal("Randonnée", sortie.TypeSortie);
        Assert.Equal("Étudiants", sortie.PublicConcerne);
        Assert.Equal(new TimeOnly(9, 0), sortie.HeureDebut);
        Assert.Equal<TimeOnly?>(new TimeOnly(17, 0), sortie.HeureFin);
        Assert.Equal(TimeSpan.Zero, sortie.DateSortie.TimeOfDay);
        Assert.Equal(DateTimeKind.Utc, sortie.DateSortie.Kind);
        Assert.True(sortie.DateCreation > DateTime.UtcNow.AddMinutes(-5));
        Assert.Null(sortie.DateModification);
    }

    [Fact]
    public async Task Creation_SansHeureFin_Retourne201AvecHeureFinNulle()
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var requete = RequeteSortie();
        requete.Remove("heureFin");

        var response = await client.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal(JsonValueKind.Null, racine.GetProperty("heureFin").ValueKind);
        var sortie = await LireSortieAsync(racine.GetProperty("id").GetInt32());
        Assert.NotNull(sortie);
        Assert.Null(sortie.HeureFin);
    }

    [Theory]
    [InlineData("titre")]
    [InlineData("description")]
    [InlineData("typeSortie")]
    [InlineData("lieu")]
    [InlineData("publicConcerne")]
    [InlineData("dateSortie")]
    [InlineData("heureDebut")]
    [InlineData("dateLimiteReservation")]
    public async Task Creation_ChampObligatoireManquant_Retourne400(string champ)
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var requete = RequeteSortie();
        requete.Remove(champ);

        var response = await client.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Sorties);
    }

    [Theory]
    [InlineData("titre", "   ")]
    [InlineData("description", "  ")]
    [InlineData("typeSortie", "")]
    [InlineData("lieu", " ")]
    [InlineData("publicConcerne", "\t")]
    public async Task Creation_ChampObligatoireVide_Retourne400(string champ, string valeur)
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var requete = RequeteSortie();
        requete[champ] = valeur;

        var response = await client.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Sorties);
    }

    [Theory]
    [InlineData("nombrePlaces", 0)]
    [InlineData("nombrePlaces", -3)]
    [InlineData("prix", -1)]
    public async Task Creation_CapaciteOuFraisInvalides_Retourne400(string champ, int valeur)
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var requete = RequeteSortie();
        requete[champ] = valeur;

        var response = await client.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Sorties);
    }

    [Theory]
    [InlineData("debutDansLePasse")]
    [InlineData("dateLimiteDansLePasse")]
    [InlineData("dateLimiteEgaleAuDebut")]
    [InlineData("dateLimiteApresLeDebut")]
    [InlineData("heureFinEgaleHeureDebut")]
    [InlineData("heureFinAvantHeureDebut")]
    public async Task Creation_DatesOuHeuresIncoherentes_Retourne400(string cas)
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var requete = RequeteSortie();
        var dateSortie = (DateTime)requete["dateSortie"]!;
        var heureDebut = (TimeOnly)requete["heureDebut"]!;

        switch (cas)
        {
            case "debutDansLePasse":
                requete["dateSortie"] = DateTime.UtcNow.Date.AddDays(-1);
                requete["dateLimiteReservation"] = DateTime.UtcNow.AddDays(-2);
                break;
            case "dateLimiteDansLePasse":
                requete["dateLimiteReservation"] = DateTime.UtcNow.AddMinutes(-1);
                break;
            case "dateLimiteEgaleAuDebut":
                requete["dateLimiteReservation"] = dateSortie + heureDebut.ToTimeSpan();
                break;
            case "dateLimiteApresLeDebut":
                requete["dateLimiteReservation"] = dateSortie.AddDays(1);
                break;
            case "heureFinEgaleHeureDebut":
                requete["heureFin"] = heureDebut;
                break;
            case "heureFinAvantHeureDebut":
                requete["heureFin"] = heureDebut.AddHours(-1);
                break;
        }

        var response = await client.PostAsJsonAsync(EndpointSorties, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Sorties);
    }

    [Fact]
    public async Task Creation_ParEtudiant_Retourne403EtNeCreeRien()
    {
        var (_, etudiant) = await EtudiantConnecteAsync();

        var response = await etudiant.PostAsJsonAsync(EndpointSorties, RequeteSortie());

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Sorties);
    }

    [Fact]
    public async Task RoutesSorties_SansAuthentification_Retournent401SansRedirection()
    {
        var client = CreerClient();
        const int sortieId = 1;

        var reponses = new[]
        {
            await client.GetAsync(EndpointMesSorties),
            await client.PostAsJsonAsync(EndpointSorties, RequeteSortie()),
            await client.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", RequeteSortie()),
            await client.PostAsync($"{EndpointSorties}/{sortieId}/publier", null),
            await client.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null),
            await client.PostAsync($"{EndpointSorties}/{sortieId}/terminer", null),
            await client.DeleteAsync($"{EndpointSorties}/{sortieId}")
        };

        foreach (var response in reponses)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
            Assert.False(response.Headers.Contains("Location"));
        }
    }

    [Fact]
    public async Task RoutesGestion_Etudiant_Retourne403SansModifierLaSortie()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        var (_, etudiant) = await EtudiantConnecteAsync();

        var reponses = new[]
        {
            await etudiant.GetAsync(EndpointMesSorties),
            await etudiant.PostAsJsonAsync(EndpointSorties, RequeteSortie()),
            await etudiant.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", RequeteSortie("Titre piraté")),
            await etudiant.PostAsync($"{EndpointSorties}/{sortieId}/publier", null),
            await etudiant.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null),
            await etudiant.PostAsync($"{EndpointSorties}/{sortieId}/terminer", null),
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
        Assert.Equal(StatutSortie.Brouillon, sortie.Statut);
        Assert.Null(sortie.DateModification);
    }

    [Fact]
    public async Task RoutesGestion_OrganisateurNonProprietaire_Retourne403SansModifierLaSortie()
    {
        var (_, organisateurA) = await OrganisateurConnecteAsync("org.a@example.com", "ORG-2026-001");
        var (_, organisateurB) = await OrganisateurConnecteAsync("org.b@example.com", "ORG-2026-002");
        var sortieId = await CreerSortieAsync(organisateurA, "Sortie de A");

        var reponses = new[]
        {
            await organisateurB.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", RequeteSortie("Titre piraté")),
            await organisateurB.PostAsync($"{EndpointSorties}/{sortieId}/publier", null),
            await organisateurB.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null),
            await organisateurB.PostAsync($"{EndpointSorties}/{sortieId}/terminer", null),
            await organisateurB.DeleteAsync($"{EndpointSorties}/{sortieId}")
        };

        foreach (var response in reponses)
        {
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }

        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal("Sortie de A", sortie.Titre);
        Assert.Equal(StatutSortie.Brouillon, sortie.Statut);
        Assert.Null(sortie.DateModification);
    }

    [Fact]
    public async Task Modification_Proprietaire_MetAJourChampsSansChangerProprietaireNiStatut()
    {
        var (organisateur, client) = await OrganisateurConnecteAsync();
        var (autreOrganisateur, _) = await OrganisateurConnecteAsync("autre@example.com", "ORG-2026-002");
        var sortieId = await CreerSortieAsync(client);
        var avant = await LireSortieAsync(sortieId);
        Assert.NotNull(avant);

        var requete = RequeteSortie("Randonnée modifiée");
        requete["description"] = "Description modifiée";
        requete["typeSortie"] = "Sport";
        requete["lieu"] = "Montagne";
        requete["dateSortie"] = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(12), DateTimeKind.Utc);
        requete["heureDebut"] = new TimeOnly(10, 30);
        requete["heureFin"] = new TimeOnly(16, 0);
        requete["nombrePlaces"] = 20;
        requete["publicConcerne"] = "Tout public";
        requete["prix"] = 0m;
        requete["dateLimiteReservation"] = DateTime.UtcNow.AddDays(7);
        requete["organisateurId"] = autreOrganisateur.Id;
        requete["statut"] = "Complete";
        requete["dateCreation"] = new DateTime(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        requete["dateModification"] = new DateTime(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        var response = await client.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", requete);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal("Randonnée modifiée", racine.GetProperty("titre").GetString());
        Assert.Equal("Description modifiée", racine.GetProperty("description").GetString());
        Assert.Equal("Sport", racine.GetProperty("typeSortie").GetString());
        Assert.Equal("Montagne", racine.GetProperty("lieu").GetString());
        Assert.Equal(
            new TimeOnly(10, 30),
            TimeOnly.Parse(racine.GetProperty("heureDebut").GetString()!, CultureInfo.InvariantCulture));
        Assert.Equal(
            new TimeOnly(16, 0),
            TimeOnly.Parse(racine.GetProperty("heureFin").GetString()!, CultureInfo.InvariantCulture));
        Assert.Equal(20, racine.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal("Tout public", racine.GetProperty("publicConcerne").GetString());
        Assert.Equal(0m, racine.GetProperty("prix").GetDecimal());
        Assert.Equal(organisateur.Id, racine.GetProperty("organisateurId").GetInt32());
        Assert.Equal("Brouillon", racine.GetProperty("statut").GetString());
        Assert.NotEqual(JsonValueKind.Null, racine.GetProperty("dateModification").ValueKind);

        var apres = await LireSortieAsync(sortieId);
        Assert.NotNull(apres);
        Assert.Equal("Sport", apres.TypeSortie);
        Assert.Equal("Tout public", apres.PublicConcerne);
        Assert.Equal(0m, apres.Prix);
        Assert.Equal(TimeSpan.Zero, apres.DateSortie.TimeOfDay);
        Assert.Equal(organisateur.Id, apres.OrganisateurId);
        Assert.Equal(StatutSortie.Brouillon, apres.Statut);
        Assert.Equal(avant.DateCreation, apres.DateCreation);
        Assert.NotNull(apres.DateModification);
    }

    [Fact]
    public async Task Modification_SortiePubliee_EstAutorisee()
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(client);
        await ModifierSortieEnBaseAsync(sortieId, sortie => sortie.Statut = StatutSortie.Publiee);

        var response = await client.PutAsJsonAsync(
            $"{EndpointSorties}/{sortieId}", RequeteSortie("Randonnée publiée modifiée"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal("Publiee", racine.GetProperty("statut").GetString());
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Publiee, sortie.Statut);
        Assert.Equal("Randonnée publiée modifiée", sortie.Titre);
    }

    [Theory]
    [InlineData(StatutSortie.Complete)]
    [InlineData(StatutSortie.Terminee)]
    [InlineData(StatutSortie.Annulee)]
    public async Task Modification_StatutNonModifiable_Retourne409(StatutSortie statutInitial)
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(client);
        await ModifierSortieEnBaseAsync(sortieId, sortie => sortie.Statut = statutInitial);

        var response = await client.PutAsJsonAsync(
            $"{EndpointSorties}/{sortieId}", RequeteSortie("Nouveau titre"));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal("Randonnée au parc", sortie.Titre);
        Assert.Equal(statutInitial, sortie.Statut);
        Assert.Null(sortie.DateModification);
    }

    [Theory]
    [InlineData("capaciteNulle")]
    [InlineData("prixNegatif")]
    [InlineData("titreVide")]
    [InlineData("heureFinAvantDebut")]
    [InlineData("dateLimiteApresDebut")]
    [InlineData("dateDebutPasse")]
    public async Task Modification_DonneesInvalides_Retourne400EtConserveLaSortie(string cas)
    {
        var (_, client) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(client);
        var requete = RequeteSortie("Titre modifié");
        var dateSortie = (DateTime)requete["dateSortie"]!;
        var heureDebut = (TimeOnly)requete["heureDebut"]!;

        switch (cas)
        {
            case "capaciteNulle":
                requete["nombrePlaces"] = 0;
                break;
            case "prixNegatif":
                requete["prix"] = -1;
                break;
            case "titreVide":
                requete["titre"] = "   ";
                break;
            case "heureFinAvantDebut":
                requete["heureFin"] = heureDebut.AddHours(-1);
                break;
            case "dateLimiteApresDebut":
                requete["dateLimiteReservation"] = dateSortie.AddDays(1);
                break;
            case "dateDebutPasse":
                requete["dateSortie"] = DateTime.UtcNow.Date.AddDays(-1);
                requete["dateLimiteReservation"] = DateTime.UtcNow.AddDays(-2);
                break;
        }

        var response = await client.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal("Randonnée au parc", sortie.Titre);
        Assert.Equal("Randonnée", sortie.TypeSortie);
        Assert.Equal(30, sortie.NombrePlaces);
        Assert.Equal(2500m, sortie.Prix);
        Assert.Equal(StatutSortie.Brouillon, sortie.Statut);
        Assert.Null(sortie.DateModification);
    }

    [Fact]
    public async Task Modification_CapaciteInferieureAuxReservationsConfirmees_Retourne409()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var (etudiant1, _) = await EtudiantConnecteAsync("etudiant1@example.com", "ETU-2026-001");
        var (etudiant2, _) = await EtudiantConnecteAsync("etudiant2@example.com", "ETU-2026-002");
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie =>
        {
            sortie.Statut = StatutSortie.Publiee;
            sortie.NombrePlaces = 5;
        });
        await AjouterReservationAsync(sortieId, etudiant1.Id, StatutReservation.Confirmee);
        await AjouterReservationAsync(sortieId, etudiant2.Id, StatutReservation.Confirmee);

        var requete = RequeteSortie("Titre modifié");
        requete["nombrePlaces"] = 1;
        var refus = await organisateur.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", requete);

        Assert.Equal(HttpStatusCode.Conflict, refus.StatusCode);
        var inchangee = await LireSortieAsync(sortieId);
        Assert.NotNull(inchangee);
        Assert.Equal(5, inchangee.NombrePlaces);
        Assert.Equal("Randonnée au parc", inchangee.Titre);

        requete["nombrePlaces"] = 2;
        var accepte = await organisateur.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", requete);

        Assert.Equal(HttpStatusCode.OK, accepte.StatusCode);
        var modifiee = await LireSortieAsync(sortieId);
        Assert.NotNull(modifiee);
        Assert.Equal(2, modifiee.NombrePlaces);
        Assert.Equal("Titre modifié", modifiee.Titre);
    }

    [Fact]
    public async Task Modification_NePassePasAutomatiquementACompleteQuandLaCapaciteEstAtteinte()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var (etudiant1, _) = await EtudiantConnecteAsync("etudiant1@example.com", "ETU-2026-001");
        var (etudiant2, _) = await EtudiantConnecteAsync("etudiant2@example.com", "ETU-2026-002");
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie =>
        {
            sortie.Statut = StatutSortie.Publiee;
            sortie.NombrePlaces = 2;
        });
        await AjouterReservationAsync(sortieId, etudiant1.Id, StatutReservation.EnAttente);
        await AjouterReservationAsync(sortieId, etudiant2.Id, StatutReservation.EnAttente);

        var requete = RequeteSortie("Sortie toujours ouverte");
        requete["nombrePlaces"] = 2;
        var response = await organisateur.PutAsJsonAsync($"{EndpointSorties}/{sortieId}", requete);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal("Publiee", racine.GetProperty("statut").GetString());
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Publiee, sortie.Statut);
    }

    [Fact]
    public async Task Publication_BrouillonAvecDatesFutures_PasseAPubliee()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/publier", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal("Publiee", racine.GetProperty("statut").GetString());
        Assert.NotEqual(JsonValueKind.Null, racine.GetProperty("dateModification").ValueKind);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Publiee, sortie.Statut);
        Assert.NotNull(sortie.DateModification);

        var seconde = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/publier", null);
        Assert.Equal(HttpStatusCode.Conflict, seconde.StatusCode);
    }

    [Theory]
    [InlineData("debutPasse")]
    [InlineData("dateLimitePassee")]
    public async Task Publication_DatePassee_Retourne409(string cas)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie =>
        {
            if (cas == "debutPasse")
            {
                sortie.DateSortie = DateTime.UtcNow.Date.AddDays(-1);
                sortie.DateLimiteReservation = DateTime.UtcNow.AddDays(-2);
            }
            else
            {
                sortie.DateLimiteReservation = DateTime.UtcNow.AddHours(-1);
            }
        });

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/publier", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Brouillon, sortie.Statut);
    }

    [Theory]
    [InlineData(StatutSortie.Publiee)]
    [InlineData(StatutSortie.Complete)]
    [InlineData(StatutSortie.Terminee)]
    [InlineData(StatutSortie.Annulee)]
    public async Task Publication_StatutNonBrouillon_Retourne409(StatutSortie statutInitial)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie => sortie.Statut = statutInitial);

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/publier", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(statutInitial, sortie.Statut);
    }

    [Theory]
    [InlineData(StatutSortie.Brouillon)]
    [InlineData(StatutSortie.Publiee)]
    [InlineData(StatutSortie.Complete)]
    public async Task Annulation_Proprietaire_StatutActif_PasseAAnnulee(StatutSortie statutInitial)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie => sortie.Statut = statutInitial);

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal("Annulee", racine.GetProperty("statut").GetString());
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Annulee, sortie.Statut);
        Assert.NotNull(sortie.DateModification);
    }

    [Theory]
    [InlineData(StatutSortie.Annulee)]
    [InlineData(StatutSortie.Terminee)]
    public async Task Annulation_StatutIncompatible_Retourne409(StatutSortie statutInitial)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie => sortie.Statut = statutInitial);

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(statutInitial, sortie.Statut);
        Assert.Null(sortie.DateModification);
    }

    [Fact]
    public async Task Annulation_ConserveLesReservationsEtPaiementsLies()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var (etudiant1, _) = await EtudiantConnecteAsync("etudiant1@example.com", "ETU-2026-001");
        var (etudiant2, _) = await EtudiantConnecteAsync("etudiant2@example.com", "ETU-2026-002");
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie => sortie.Statut = StatutSortie.Publiee);
        var reservation1Id = await AjouterReservationAsync(sortieId, etudiant1.Id, StatutReservation.Confirmee);
        var reservation2Id = await AjouterReservationAsync(sortieId, etudiant2.Id, StatutReservation.EnAttente);
        var paiementId = await AjouterPaiementAsync(reservation1Id, 2500m, StatutPaiement.Reussi);

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Annulee, sortie.Statut);

        var reservations = await LireReservationsAsync(sortieId);
        Assert.Equal(2, reservations.Count);
        var reservation1 = reservations.Single(reservation => reservation.Id == reservation1Id);
        var reservation2 = reservations.Single(reservation => reservation.Id == reservation2Id);
        Assert.Equal(StatutReservation.Confirmee, reservation1.Statut);
        Assert.Equal(StatutReservation.EnAttente, reservation2.Statut);

        var paiement = await LirePaiementAsync(paiementId);
        Assert.NotNull(paiement);
        Assert.Equal(StatutPaiement.Reussi, paiement.Statut);
        Assert.Equal(2500m, paiement.Montant);
        Assert.Equal(reservation1Id, paiement.ReservationId);
    }

    [Fact]
    public async Task Annulation_EstIrreversibleViaLesRoutesExistantes()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        Assert.Equal(
            HttpStatusCode.OK,
            (await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null)).StatusCode);

        var republication = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/publier", null);
        var modification = await organisateur.PutAsJsonAsync(
            $"{EndpointSorties}/{sortieId}", RequeteSortie("Réouverture"));
        var terminaison = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/terminer", null);
        var suppression = await organisateur.DeleteAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.Conflict, republication.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, modification.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, terminaison.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, suppression.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Annulee, sortie.Statut);
    }

    [Theory]
    [InlineData(StatutSortie.Publiee)]
    [InlineData(StatutSortie.Complete)]
    [InlineData(StatutSortie.Terminee)]
    [InlineData(StatutSortie.Annulee)]
    public async Task Suppression_SortieNonBrouillon_Retourne409EtConserveLaSortie(StatutSortie statutInitial)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie => sortie.Statut = statutInitial);

        var response = await organisateur.DeleteAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(statutInitial, sortie.Statut);
    }

    [Fact]
    public async Task Suppression_BrouillonAvecReservation_Retourne409EtConserveLaSortie()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var (etudiant, _) = await EtudiantConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await AjouterReservationAsync(sortieId, etudiant.Id, StatutReservation.EnAttente);

        var response = await organisateur.DeleteAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Brouillon, sortie.Statut);
        Assert.Single(await LireReservationsAsync(sortieId));
    }

    [Theory]
    [InlineData(StatutSortie.Publiee)]
    [InlineData(StatutSortie.Complete)]
    public async Task Terminaison_ApresLaFin_PasseATerminee(StatutSortie statutInitial)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie =>
        {
            sortie.Statut = statutInitial;
            sortie.DateSortie = DateTime.UtcNow.Date.AddDays(-1);
            sortie.HeureDebut = new TimeOnly(9, 0);
            sortie.HeureFin = new TimeOnly(17, 0);
            sortie.DateLimiteReservation = DateTime.UtcNow.AddDays(-3);
        });

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/terminer", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal("Terminee", racine.GetProperty("statut").GetString());
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Terminee, sortie.Statut);
        Assert.NotNull(sortie.DateModification);
    }

    [Fact]
    public async Task Terminaison_SansHeureFin_UtiliseLeDebutCommeReference()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        await ModifierSortieEnBaseAsync(sortieId, sortie =>
        {
            sortie.Statut = StatutSortie.Publiee;
            sortie.DateSortie = DateTime.UtcNow.Date.AddDays(-1);
            sortie.HeureDebut = new TimeOnly(9, 0);
            sortie.HeureFin = null;
            sortie.DateLimiteReservation = DateTime.UtcNow.AddDays(-3);
        });

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/terminer", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(StatutSortie.Terminee, sortie.Statut);
    }

    [Theory]
    [InlineData("pasEncoreTerminee")]
    [InlineData("brouillon")]
    [InlineData("annulee")]
    [InlineData("dejaTerminee")]
    public async Task Terminaison_Incoherente_Retourne409(string cas)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAsync(organisateur);
        var statutAttendu = cas switch
        {
            "pasEncoreTerminee" => StatutSortie.Publiee,
            "brouillon" => StatutSortie.Brouillon,
            "annulee" => StatutSortie.Annulee,
            _ => StatutSortie.Terminee
        };
        await ModifierSortieEnBaseAsync(sortieId, sortie =>
        {
            sortie.Statut = statutAttendu;
            if (cas != "pasEncoreTerminee")
            {
                sortie.DateSortie = DateTime.UtcNow.Date.AddDays(-1);
                sortie.HeureDebut = new TimeOnly(9, 0);
                sortie.HeureFin = new TimeOnly(17, 0);
                sortie.DateLimiteReservation = DateTime.UtcNow.AddDays(-3);
            }
        });

        var response = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/terminer", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var sortie = await LireSortieAsync(sortieId);
        Assert.NotNull(sortie);
        Assert.Equal(statutAttendu, sortie.Statut);
        Assert.Null(sortie.DateModification);
    }

    [Fact]
    public void Statuts_ContientLesCinqStatutsEtConserveLesValeursExistantes()
    {
        Assert.Equal(
            new[] { "Brouillon", "Publiee", "Annulee", "Terminee", "Complete" },
            Enum.GetNames<StatutSortie>());
        Assert.Equal(0, (int)StatutSortie.Brouillon);
        Assert.Equal(1, (int)StatutSortie.Publiee);
        Assert.Equal(2, (int)StatutSortie.Annulee);
        Assert.Equal(3, (int)StatutSortie.Terminee);
        Assert.Equal(4, (int)StatutSortie.Complete);
    }
}
