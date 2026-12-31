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

public sealed class ConsultationSortiesTests : IDisposable
{
    private const string EndpointConnexion = "/api/auth/connexion";
    private const string EndpointSorties = "/api/sorties";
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
            Filiere = "Génie Informatique",
            Niveau = "L3",
            Role = role,
            DateCreation = DateTime.UtcNow
        };
        utilisateur.MotDePasseHash = passwordHasher.HashPassword(utilisateur, MotDePasse);

        db.Utilisateurs.Add(utilisateur);
        await db.SaveChangesAsync();
        return utilisateur;
    }

    private async Task<(Utilisateur Organisateur, HttpClient Client)> OrganisateurConnecteAsync()
    {
        const string email = "organisateur@example.com";
        var organisateur = await CreerUtilisateurAsync(RoleUtilisateur.Organisateur, email, "ORG-2026-001");
        var client = CreerClient();
        var response = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = email, motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (organisateur, client);
    }

    private static Dictionary<string, object?> RequeteSortie(
        string titre = "Randonnée au parc", int nombrePlaces = 30) => new()
    {
        ["titre"] = titre,
        ["description"] = "Une sortie détente",
        ["typeSortie"] = "Randonnée",
        ["lieu"] = "Parc national",
        ["dateSortie"] = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(10), DateTimeKind.Utc),
        ["heureDebut"] = new TimeOnly(9, 0),
        ["heureFin"] = new TimeOnly(17, 0),
        ["nombrePlaces"] = nombrePlaces,
        ["publicConcerne"] = "Étudiants",
        ["prix"] = 2500m,
        ["dateLimiteReservation"] = DateTime.UtcNow.AddDays(5)
    };

    private static async Task<JsonElement> LireJsonAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.Clone();
    }

    private static async Task<int> CreerSortieAsync(
        HttpClient organisateur, string titre = "Randonnée au parc", int nombrePlaces = 30)
    {
        var response = await organisateur.PostAsJsonAsync(
            EndpointSorties, RequeteSortie(titre, nombrePlaces));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await LireJsonAsync(response)).GetProperty("id").GetInt32();
    }

    private async Task ModifierSortieEnBaseAsync(int id, Action<Sortie> modifier)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var sortie = await db.Sorties.SingleAsync(s => s.Id == id);
        modifier(sortie);
        await db.SaveChangesAsync();
    }

    private async Task<int> CreerSortieAvecStatutAsync(
        HttpClient organisateur, StatutSortie statut, string titre, int nombrePlaces = 30)
    {
        var id = await CreerSortieAsync(organisateur, titre, nombrePlaces);
        await ModifierSortieEnBaseAsync(id, sortie => sortie.Statut = statut);
        return id;
    }

    private async Task<Sortie?> LireSortieAsync(int id)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Sorties.AsNoTracking().SingleOrDefaultAsync(sortie => sortie.Id == id);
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

    private async Task AjouterPaiementAsync(int reservationId, StatutPaiement statut)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        db.Paiements.Add(new Paiement
        {
            ReservationId = reservationId,
            Montant = 2500m,
            Statut = statut,
            DateCreation = DateTime.UtcNow,
            DateConfirmation = statut == StatutPaiement.Reussi ? DateTime.UtcNow : null
        });
        await db.SaveChangesAsync();
    }

    private static void AssertSansDonneesSensibles(JsonElement sortie, string json)
    {
        Assert.False(sortie.TryGetProperty("motDePasseHash", out _));
        Assert.False(sortie.TryGetProperty("email", out _));
        Assert.False(sortie.TryGetProperty("matricule", out _));
        Assert.False(sortie.TryGetProperty("versionSession", out _));
        Assert.False(sortie.TryGetProperty("organisateurId", out _));
        Assert.False(sortie.TryGetProperty("dateCreation", out _));
        Assert.False(sortie.TryGetProperty("dateModification", out _));
        Assert.DoesNotContain("motDePasseHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("versionSession", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("organisateur@example.com", json, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Liste_SansAuthentification_RetournePublieesEtCompletesUniquement()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        await CreerSortieAvecStatutAsync(organisateur, StatutSortie.Brouillon, "Brouillon");
        var publiee = await CreerSortieAvecStatutAsync(organisateur, StatutSortie.Publiee, "Publiée");
        await CreerSortieAvecStatutAsync(organisateur, StatutSortie.Annulee, "Annulée");
        await CreerSortieAvecStatutAsync(organisateur, StatutSortie.Terminee, "Terminée");
        var complete = await CreerSortieAvecStatutAsync(
            organisateur, StatutSortie.Complete, "Complète", nombrePlaces: 5);

        var client = CreerClient();
        var response = await client.GetAsync(EndpointSorties);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal(JsonValueKind.Array, racine.ValueKind);
        var entrees = racine.EnumerateArray().ToList();
        Assert.Equal(
            new[] { publiee, complete }.Order().ToArray(),
            entrees.Select(sortie => sortie.GetProperty("id").GetInt32()).Order().ToArray());

        var entreePubliee = entrees.Single(sortie => sortie.GetProperty("id").GetInt32() == publiee);
        Assert.Equal("Publiee", entreePubliee.GetProperty("statut").GetString());
        Assert.Equal(30, entreePubliee.GetProperty("placesDisponibles").GetInt32());

        var entreeComplete = entrees.Single(sortie => sortie.GetProperty("id").GetInt32() == complete);
        Assert.Equal("Complete", entreeComplete.GetProperty("statut").GetString());
        Assert.Equal(5, entreeComplete.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal(0, entreeComplete.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(0, entreeComplete.GetProperty("placesDisponibles").GetInt32());
    }

    [Fact]
    public async Task Liste_RetourneInformationsUtilesSansDonneesSensibles()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(organisateur, StatutSortie.Publiee, "Randonnée publiée");

        var client = CreerClient();
        var response = await client.GetAsync(EndpointSorties);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        using var document = JsonDocument.Parse(json);
        var entree = document.RootElement.EnumerateArray()
            .Single(sortie => sortie.GetProperty("id").GetInt32() == sortieId);
        AssertSansDonneesSensibles(entree, json);
        Assert.Equal("Randonnée publiée", entree.GetProperty("titre").GetString());
        Assert.Equal("Une sortie détente", entree.GetProperty("description").GetString());
        Assert.Equal("Randonnée", entree.GetProperty("typeSortie").GetString());
        Assert.Equal("Parc national", entree.GetProperty("lieu").GetString());
        Assert.Equal("Étudiants", entree.GetProperty("publicConcerne").GetString());
        Assert.Equal(2500m, entree.GetProperty("prix").GetDecimal());
        Assert.Equal(30, entree.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal(0, entree.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(30, entree.GetProperty("placesDisponibles").GetInt32());
        Assert.Equal(
            new TimeOnly(9, 0),
            TimeOnly.Parse(entree.GetProperty("heureDebut").GetString()!, CultureInfo.InvariantCulture));
        Assert.Equal(
            new TimeOnly(17, 0),
            TimeOnly.Parse(entree.GetProperty("heureFin").GetString()!, CultureInfo.InvariantCulture));
        Assert.True(entree.GetProperty("dateSortie").GetDateTime() > DateTime.UtcNow.Date);
        Assert.True(entree.GetProperty("dateLimiteReservation").GetDateTime() > DateTime.UtcNow);
        Assert.Equal("Nom", entree.GetProperty("organisateurNom").GetString());
        Assert.Equal("Prenom", entree.GetProperty("organisateurPrenom").GetString());
    }

    [Fact]
    public async Task Detail_SortiePubliee_Retourne200EtCoherentAvecLaListe()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(
            organisateur, StatutSortie.Publiee, "Randonnée détaillée", nombrePlaces: 12);

        var client = CreerClient();
        var response = await client.GetAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        using var document = JsonDocument.Parse(json);
        var racine = document.RootElement;
        AssertSansDonneesSensibles(racine, json);
        Assert.Equal(sortieId, racine.GetProperty("id").GetInt32());
        Assert.Equal("Randonnée détaillée", racine.GetProperty("titre").GetString());
        Assert.Equal("Une sortie détente", racine.GetProperty("description").GetString());
        Assert.Equal("Randonnée", racine.GetProperty("typeSortie").GetString());
        Assert.Equal("Parc national", racine.GetProperty("lieu").GetString());
        Assert.Equal("Étudiants", racine.GetProperty("publicConcerne").GetString());
        Assert.Equal(2500m, racine.GetProperty("prix").GetDecimal());
        Assert.Equal(12, racine.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal(0, racine.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(12, racine.GetProperty("placesDisponibles").GetInt32());
        Assert.Equal("Publiee", racine.GetProperty("statut").GetString());
        Assert.Equal("Nom", racine.GetProperty("organisateurNom").GetString());
        Assert.Equal("Prenom", racine.GetProperty("organisateurPrenom").GetString());

        var liste = await LireJsonAsync(await client.GetAsync(EndpointSorties));
        var entreeListe = liste.EnumerateArray()
            .Single(sortie => sortie.GetProperty("id").GetInt32() == sortieId);
        var proprietesCommunes = new[]
        {
            "titre", "description", "typeSortie", "lieu", "dateSortie", "heureDebut", "heureFin",
            "publicConcerne", "prix", "dateLimiteReservation", "nombrePlaces", "reservationsConfirmees",
            "placesDisponibles", "statut", "organisateurNom", "organisateurPrenom"
        };
        foreach (var propriete in proprietesCommunes)
        {
            Assert.Equal(
                entreeListe.GetProperty(propriete).GetRawText(),
                racine.GetProperty(propriete).GetRawText());
        }
    }

    [Fact]
    public async Task Detail_SortieInexistante_Retourne404()
    {
        var client = CreerClient();

        var response = await client.GetAsync($"{EndpointSorties}/99999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData(StatutSortie.Brouillon)]
    [InlineData(StatutSortie.Annulee)]
    [InlineData(StatutSortie.Terminee)]
    public async Task Detail_SortieNonPublique_Retourne404(StatutSortie statutInitial)
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(
            organisateur, statutInitial, $"Sortie {statutInitial}");
        var client = CreerClient();

        var response = await client.GetAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task PlacesDisponibles_SansReservation_EgaleCapaciteTotale()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(
            organisateur, StatutSortie.Publiee, "Sans réservation", nombrePlaces: 5);
        var client = CreerClient();

        var response = await client.GetAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal(5, racine.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal(0, racine.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(5, racine.GetProperty("placesDisponibles").GetInt32());
    }

    [Fact]
    public async Task PlacesDisponibles_CompteUniquementLesReservationsConfirmees()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(
            organisateur, StatutSortie.Publiee, "Avec réservations", nombrePlaces: 5);
        var etudiant1 = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e1@example.com", "ETU-2026-001");
        var etudiant2 = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e2@example.com", "ETU-2026-002");
        var etudiant3 = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e3@example.com", "ETU-2026-003");
        var etudiant4 = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e4@example.com", "ETU-2026-004");

        await AjouterReservationAsync(sortieId, etudiant1.Id, StatutReservation.Confirmee);
        var reservation2 = await AjouterReservationAsync(sortieId, etudiant2.Id, StatutReservation.Confirmee);
        await AjouterPaiementAsync(reservation2, StatutPaiement.Reussi);
        var reservation3 = await AjouterReservationAsync(sortieId, etudiant3.Id, StatutReservation.EnAttente);
        await AjouterPaiementAsync(reservation3, StatutPaiement.Echoue);
        var reservation4 = await AjouterReservationAsync(sortieId, etudiant4.Id, StatutReservation.Annulee);
        await AjouterPaiementAsync(reservation4, StatutPaiement.Reussi);

        var client = CreerClient();
        var detailResponse = await client.GetAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.OK, detailResponse.StatusCode);
        var detail = await LireJsonAsync(detailResponse);
        Assert.Equal(5, detail.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal(2, detail.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(3, detail.GetProperty("placesDisponibles").GetInt32());

        var liste = await LireJsonAsync(await client.GetAsync(EndpointSorties));
        var entreeListe = liste.EnumerateArray()
            .Single(sortie => sortie.GetProperty("id").GetInt32() == sortieId);
        Assert.Equal(2, entreeListe.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(3, entreeListe.GetProperty("placesDisponibles").GetInt32());
    }

    [Fact]
    public async Task PlacesDisponibles_SortieComplete_AfficheZeroPlace()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(
            organisateur, StatutSortie.Complete, "Sortie complète", nombrePlaces: 5);
        var etudiant = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e1@example.com", "ETU-2026-001");
        await AjouterReservationAsync(sortieId, etudiant.Id, StatutReservation.Confirmee);
        var client = CreerClient();

        var response = await client.GetAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal("Complete", racine.GetProperty("statut").GetString());
        Assert.Equal(5, racine.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal(1, racine.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(0, racine.GetProperty("placesDisponibles").GetInt32());

        var liste = await LireJsonAsync(await client.GetAsync(EndpointSorties));
        var entreeListe = liste.EnumerateArray()
            .Single(sortie => sortie.GetProperty("id").GetInt32() == sortieId);
        Assert.Equal("Complete", entreeListe.GetProperty("statut").GetString());
        Assert.Equal(0, entreeListe.GetProperty("placesDisponibles").GetInt32());
    }

    [Fact]
    public async Task PlacesDisponibles_SiReservationsConfirmeesDepassentCapacite_ResteZero()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(
            organisateur, StatutSortie.Publiee, "Capacité dépassée", nombrePlaces: 1);
        var etudiant1 = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e1@example.com", "ETU-2026-001");
        var etudiant2 = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e2@example.com", "ETU-2026-002");
        await AjouterReservationAsync(sortieId, etudiant1.Id, StatutReservation.Confirmee);
        await AjouterReservationAsync(sortieId, etudiant2.Id, StatutReservation.Confirmee);
        var client = CreerClient();

        var response = await client.GetAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        Assert.Equal(1, racine.GetProperty("nombrePlaces").GetInt32());
        Assert.Equal(2, racine.GetProperty("reservationsConfirmees").GetInt32());
        Assert.Equal(0, racine.GetProperty("placesDisponibles").GetInt32());
    }

    [Fact]
    public async Task Consultation_NeModifiePasLesDonnees()
    {
        var (_, organisateur) = await OrganisateurConnecteAsync();
        var sortieId = await CreerSortieAvecStatutAsync(organisateur, StatutSortie.Publiee, "Lecture seule");
        var etudiant = await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "e1@example.com", "ETU-2026-001");
        await AjouterReservationAsync(sortieId, etudiant.Id, StatutReservation.Confirmee);
        var avant = await LireSortieAsync(sortieId);
        Assert.NotNull(avant);
        var client = CreerClient();

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(EndpointSorties)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"{EndpointSorties}/{sortieId}")).StatusCode);

        var apres = await LireSortieAsync(sortieId);
        Assert.NotNull(apres);
        Assert.Equal(avant.Titre, apres.Titre);
        Assert.Equal(avant.Statut, apres.Statut);
        Assert.Equal(avant.DateModification, apres.DateModification);
        Assert.Equal(avant.DateCreation, apres.DateCreation);
    }
}
