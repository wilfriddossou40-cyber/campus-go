using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class ReservationsEtudiantsTests : IDisposable
{
    private const string EndpointConnexion = "/api/auth/connexion";
    private const string EndpointReservations = "/api/reservations";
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

    private async Task<(Utilisateur Utilisateur, HttpClient Client)> UtilisateurConnecteAsync(
        RoleUtilisateur role, string email, string matricule)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();
        var utilisateur = new Utilisateur
        {
            Nom = "Nom",
            Prenom = "Prenom",
            Matricule = matricule,
            Email = email,
            Filiere = "Génie Informatique",
            Niveau = "L3",
            Role = role,
            DateCreation = DateTime.UtcNow
        };
        utilisateur.MotDePasseHash = hasher.HashPassword(utilisateur, MotDePasse);
        db.Utilisateurs.Add(utilisateur);
        await db.SaveChangesAsync();

        var client = CreerClient();
        var connexion = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = email, motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
        return (utilisateur, client);
    }

    private async Task<int> CreerSortieAsync(HttpClient organisateur, int places = 5, decimal prix = 0)
    {
        var dateSortie = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(10), DateTimeKind.Utc);
        var response = await organisateur.PostAsJsonAsync("/api/sorties", new
        {
            titre = "Visite d'entreprise",
            description = "Découverte des métiers",
            typeSortie = "Visite",
            lieu = "Cotonou",
            dateSortie,
            heureDebut = new TimeOnly(9, 0),
            heureFin = new TimeOnly(16, 0),
            nombrePlaces = places,
            publicConcerne = "Étudiants",
            prix,
            dateLimiteReservation = DateTime.UtcNow.AddDays(5)
        });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var id = document.RootElement.GetProperty("id").GetInt32();

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var sortie = await db.Sorties.SingleAsync(s => s.Id == id);
        sortie.Statut = StatutSortie.Publiee;
        await db.SaveChangesAsync();
        return id;
    }

    private async Task<(HttpClient Organisateur, int SortieId)> ContexteSortieAsync(
        int places = 5, decimal prix = 0)
    {
        var (_, organisateur) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Organisateur, $"org{Guid.NewGuid():N}@example.com", $"ORG-{Guid.NewGuid():N}"[..15]);
        return (organisateur, await CreerSortieAsync(organisateur, places, prix));
    }

    private static async Task<JsonElement> LireJsonAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.Clone();
    }

    private static string PdfTexte(string texte) =>
        $"<{Convert.ToHexString(Encoding.Latin1.GetBytes(texte))}> Tj";

    [Fact]
    public async Task ReservationGratuite_ConfirmeEtApparaitDansMesReservations()
    {
        var (_, organisateur, sortieId) = await SortieEtOrganisateurAsync();
        var (_, etudiant) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant1@example.com", "ETU-2026-101");

        var creation = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });

        Assert.Equal(HttpStatusCode.Created, creation.StatusCode);
        var reservation = await LireJsonAsync(creation);
        Assert.Equal("Confirmee", reservation.GetProperty("statut").GetString());
        Assert.Equal(sortieId, reservation.GetProperty("sortieId").GetInt32());
        Assert.False(string.IsNullOrWhiteSpace(reservation.GetProperty("codeReservation").GetString()));

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
            Assert.Empty(db.Paiements.Where(item => item.ReservationId == reservation.GetProperty("id").GetInt32()));
        }

        var sortiePublique = await LireJsonAsync(await _factory.CreateClient().GetAsync($"/api/sorties/{sortieId}"));
        Assert.Equal(4, sortiePublique.GetProperty("placesDisponibles").GetInt32());

        var liste = await etudiant.GetAsync($"{EndpointReservations}/miennes");
        Assert.Equal(HttpStatusCode.OK, liste.StatusCode);
        Assert.Single((await LireJsonAsync(liste)).EnumerateArray());
    }

    [Fact]
    public async Task ReservationPayante_ResteEnAttenteDePaiement()
    {
        var (_, organisateur, sortieId) = await SortieEtOrganisateurAsync(prix: 2500);
        var (_, etudiant) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant2@example.com", "ETU-2026-102");

        var response = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("EnAttentePaiement", (await LireJsonAsync(response)).GetProperty("statut").GetString());
    }

    [Fact]
    public async Task ReservationEnAttenteRepete_RetourneLaMemeReservationSansDoublon()
    {
        var (_, organisateur, sortieId) = await SortieEtOrganisateurAsync(prix: 2500);
        var (_, etudiant) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant3@example.com", "ETU-2026-103");
        var premiere = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });
        Assert.Equal(HttpStatusCode.Created, premiere.StatusCode);
        var premiereId = (await LireJsonAsync(premiere)).GetProperty("id").GetInt32();

        var seconde = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });

        Assert.Equal(HttpStatusCode.OK, seconde.StatusCode);
        Assert.Equal(premiereId, (await LireJsonAsync(seconde)).GetProperty("id").GetInt32());
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Equal(1, await db.Reservations.CountAsync(r => r.SortieId == sortieId));
    }

    [Fact]
    public async Task CapaciteAtteinte_EstRefuseeEtAnnulationLibereLaPlace()
    {
        var (_, organisateur, sortieId) = await SortieEtOrganisateurAsync(places: 1);
        var (_, premier) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant4@example.com", "ETU-2026-104");
        var (_, second) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant5@example.com", "ETU-2026-105");
        var creation = await premier.PostAsJsonAsync(EndpointReservations, new { sortieId });
        var reservationId = (await LireJsonAsync(creation)).GetProperty("id").GetInt32();

        var complet = await second.PostAsJsonAsync(EndpointReservations, new { sortieId });
        Assert.Equal(HttpStatusCode.Conflict, complet.StatusCode);

        Assert.Equal(HttpStatusCode.NoContent,
            (await premier.PostAsync($"{EndpointReservations}/{reservationId}/annuler", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Created,
            (await second.PostAsJsonAsync(EndpointReservations, new { sortieId })).StatusCode);
    }

    [Fact]
    public async Task EtudiantPeutAnnulerUneReservationImpayeeEtLaReprendre()
    {
        var (_, _, sortieId) = await SortieEtOrganisateurAsync(prix: 2500);
        var (_, etudiant) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant8@example.com", "ETU-2026-108");
        var creation = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });
        var initiale = await LireJsonAsync(creation);
        var reservationId = initiale.GetProperty("id").GetInt32();
        var codeInitial = initiale.GetProperty("codeReservation").GetString();

        Assert.Equal(HttpStatusCode.NoContent,
            (await etudiant.PostAsync($"{EndpointReservations}/{reservationId}/annuler", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,
            (await etudiant.PostAsync($"{EndpointReservations}/{reservationId}/annuler", null)).StatusCode);
        var nouvelle = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });

        Assert.Equal(HttpStatusCode.Created, nouvelle.StatusCode);
        var reouverte = await LireJsonAsync(nouvelle);
        Assert.Equal(reservationId, reouverte.GetProperty("id").GetInt32());
        Assert.Equal("EnAttentePaiement", reouverte.GetProperty("statut").GetString());
        Assert.NotEqual(codeInitial, reouverte.GetProperty("codeReservation").GetString());
    }

    [Fact]
    public async Task PaiementConfirme_ConfirmeReservationEtDiminuePlacesDisponibles()
    {
        var (_, _, sortieId) = await SortieEtOrganisateurAsync(places: 1, prix: 2500);
        var (_, etudiant) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "paiement.ok@example.com", "ETU-2026-111");
        var creation = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });
        var reservationId = (await LireJsonAsync(creation)).GetProperty("id").GetInt32();

        var avantPaiement = await LireJsonAsync(await _factory.CreateClient().GetAsync($"/api/sorties/{sortieId}"));
        Assert.Equal(1, avantPaiement.GetProperty("placesDisponibles").GetInt32());

        var checkout = await etudiant.PostAsync($"/api/paiements/reservations/{reservationId}/checkout", null);
        Assert.Equal(HttpStatusCode.OK, checkout.StatusCode);
        var checkoutJson = await LireJsonAsync(checkout);
        Assert.Contains("fedapay.com", checkoutJson.GetProperty("checkoutUrl").GetString());
        var paiementId = checkoutJson.GetProperty("paiementId").GetInt32();

        Assert.Empty((await LireJsonAsync(await etudiant.GetAsync("/api/tickets/miennes"))).EnumerateArray());

        var verification = await etudiant.GetAsync($"/api/paiements/{paiementId}/verifier");
        Assert.Equal(HttpStatusCode.OK, verification.StatusCode);
        var paiementVerifie = await LireJsonAsync(verification);
        Assert.Equal("Reussi", paiementVerifie.GetProperty("statutPaiement").GetString());
        Assert.Equal("Confirmee", paiementVerifie.GetProperty("statutReservation").GetString());
        Assert.Equal(0, (await LireJsonAsync(await _factory.CreateClient().GetAsync($"/api/sorties/{sortieId}")))
            .GetProperty("placesDisponibles").GetInt32());

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Equal(StatutReservation.Confirmee,
            (await db.Reservations.SingleAsync(item => item.Id == reservationId)).Statut);
        var tickets = (await LireJsonAsync(await etudiant.GetAsync("/api/tickets/miennes"))).EnumerateArray().ToArray();
        var ticket = Assert.Single(tickets);
        Assert.Equal(reservationId, ticket.GetProperty("reservationId").GetInt32());
        Assert.Equal(2500m, ticket.GetProperty("montantPaye").GetDecimal());
        using var pdf = await etudiant.GetAsync($"/api/tickets/{ticket.GetProperty("id").GetInt32()}/pdf");
        var pdfContent = Encoding.Latin1.GetString(await pdf.Content.ReadAsByteArrayAsync());
        Assert.Equal(HttpStatusCode.OK, pdf.StatusCode);
        Assert.Contains(PdfTexte("2 500 FCFA"), pdfContent);

        Assert.Equal(HttpStatusCode.OK,
            (await etudiant.GetAsync($"/api/paiements/{paiementId}/verifier")).StatusCode);
        Assert.Single((await LireJsonAsync(await etudiant.GetAsync("/api/tickets/miennes"))).EnumerateArray());
    }

    [Fact]
    public async Task PaiementEnAttente_NeCreePasDeTicket()
    {
        var (_, _, sortieId) = await SortieEtOrganisateurAsync(prix: 2500);
        var (_, etudiant) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "paiement.attente@example.com", "ETU-2026-114");
        var creation = await etudiant.PostAsJsonAsync(EndpointReservations, new { sortieId });
        var reservationId = (await LireJsonAsync(creation)).GetProperty("id").GetInt32();
        var checkout = await etudiant.PostAsync($"/api/paiements/reservations/{reservationId}/checkout", null);
        var paiementId = (await LireJsonAsync(checkout)).GetProperty("paiementId").GetInt32();
        _factory.FedaPay.TransactionStatus = "pending";

        var verification = await etudiant.GetAsync($"/api/paiements/{paiementId}/verifier");

        Assert.Equal(HttpStatusCode.OK, verification.StatusCode);
        Assert.Equal("EnAttente", (await LireJsonAsync(verification)).GetProperty("statutPaiement").GetString());
        Assert.Empty((await LireJsonAsync(await etudiant.GetAsync("/api/tickets/miennes"))).EnumerateArray());
    }

    [Fact]
    public async Task PaiementRefuse_AnnuleReservationEtLibereLaPlace()
    {
        var (_, _, sortieId) = await SortieEtOrganisateurAsync(places: 1, prix: 2500);
        var (_, premier) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "paiement.refus@example.com", "ETU-2026-112");
        var (_, second) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "paiement.second@example.com", "ETU-2026-113");
        var creation = await premier.PostAsJsonAsync(EndpointReservations, new { sortieId });
        var reservationId = (await LireJsonAsync(creation)).GetProperty("id").GetInt32();
        var checkout = await premier.PostAsync($"/api/paiements/reservations/{reservationId}/checkout", null);
        var paiementId = (await LireJsonAsync(checkout)).GetProperty("paiementId").GetInt32();
        _factory.FedaPay.TransactionStatus = "declined";

        var verification = await premier.GetAsync($"/api/paiements/{paiementId}/verifier");

        Assert.Equal(HttpStatusCode.OK, verification.StatusCode);
        var resultat = await LireJsonAsync(verification);
        Assert.Equal("Echoue", resultat.GetProperty("statutPaiement").GetString());
        Assert.Equal("Annulee", resultat.GetProperty("statutReservation").GetString());
        Assert.Empty((await LireJsonAsync(await premier.GetAsync("/api/tickets/miennes"))).EnumerateArray());
        Assert.Equal(HttpStatusCode.Created,
            (await second.PostAsJsonAsync(EndpointReservations, new { sortieId })).StatusCode);
    }

    [Fact]
    public async Task ReservationsMiennes_NExposePasLesReservationsDesAutresEtudiants()
    {
        var (_, _, sortieId) = await SortieEtOrganisateurAsync();
        var (_, proprietaire) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant9@example.com", "ETU-2026-109");
        var (_, autreEtudiant) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant10@example.com", "ETU-2026-110");
        await proprietaire.PostAsJsonAsync(EndpointReservations, new { sortieId });

        var liste = await autreEtudiant.GetAsync($"{EndpointReservations}/miennes");

        Assert.Equal(HttpStatusCode.OK, liste.StatusCode);
        Assert.Empty((await LireJsonAsync(liste)).EnumerateArray());
    }

    [Fact]
    public async Task Reservation_SansAuthentification_EstRefusee()
    {
        var (_, _, sortieId) = await SortieEtOrganisateurAsync();
        var anonyme = CreerClient();

        var response = await anonyme.PostAsJsonAsync(EndpointReservations, new { sortieId });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Organisateur_NePeutPasReserverEtUnEtudiantNePeutPasAnnulerLaReservationDUnAutre()
    {
        var (_, organisateur, sortieId) = await SortieEtOrganisateurAsync();
        var (_, etudiantA) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant6@example.com", "ETU-2026-106");
        var (_, etudiantB) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Etudiant, "etudiant7@example.com", "ETU-2026-107");
        var creation = await etudiantA.PostAsJsonAsync(EndpointReservations, new { sortieId });
        var reservationId = (await LireJsonAsync(creation)).GetProperty("id").GetInt32();

        Assert.Equal(HttpStatusCode.Forbidden,
            (await organisateur.PostAsJsonAsync(EndpointReservations, new { sortieId })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await etudiantB.PostAsync($"{EndpointReservations}/{reservationId}/annuler", null)).StatusCode);
    }

    private async Task<(Utilisateur Organisateur, HttpClient Client, int SortieId)> SortieEtOrganisateurAsync(
        int places = 5, decimal prix = 0)
    {
        var (organisateur, client) = await UtilisateurConnecteAsync(
            RoleUtilisateur.Organisateur,
            $"org{Guid.NewGuid():N}@example.com",
            $"ORG-{Guid.NewGuid():N}"[..15]);
        return (organisateur, client, await CreerSortieAsync(client, places, prix));
    }
}
