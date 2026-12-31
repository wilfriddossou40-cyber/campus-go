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

public sealed class GestionTicketsTests : IDisposable
{
    private const string MotDePasse = "MotDePasse123!";
    private readonly CampusGoApiFactory _factory = new();
    private readonly List<HttpClient> _clients = [];

    public void Dispose()
    {
        foreach (var client in _clients) client.Dispose();
        _factory.Dispose();
    }

    [Fact]
    public async Task SortieGratuite_CreeUnTicketAvecMontantNulEtPdfEtudiant()
    {
        var (_, sortieId) = await CreerSortieAsync(0);
        var (etudiant, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Etudiant, "Génie Informatique", "L2");

        var reservation = await etudiant.PostAsJsonAsync("/api/reservations", new { sortieId });
        Assert.Equal(HttpStatusCode.Created, reservation.StatusCode);
        var tickets = (await LireJsonAsync(await etudiant.GetAsync("/api/tickets/miennes"))).EnumerateArray().ToArray();
        var ticket = Assert.Single(tickets);
        Assert.Equal(0m, ticket.GetProperty("montantPaye").GetDecimal());
        Assert.Equal("Génie Informatique", ticket.GetProperty("filiere").GetString());
        Assert.Equal("L2", ticket.GetProperty("niveau").GetString());
        Assert.Matches("^CG-[0-9A-F]{12}$", ticket.GetProperty("numero").GetString());

        var ticketId = ticket.GetProperty("id").GetInt32();
        using var pdf = await etudiant.GetAsync($"/api/tickets/{ticketId}/pdf");
        Assert.Equal(HttpStatusCode.OK, pdf.StatusCode);
        Assert.Equal("application/pdf", pdf.Content.Headers.ContentType?.MediaType);
        var pdfBytes = await pdf.Content.ReadAsByteArrayAsync();
        Assert.StartsWith("%PDF-1.4", Encoding.ASCII.GetString(pdfBytes));
        Assert.Contains(PdfTexte("Gratuit"), Encoding.Latin1.GetString(pdfBytes));
        Assert.Contains(PdfTexte(NumeroLisible(ticket.GetProperty("numero").GetString()!)),
            Encoding.Latin1.GetString(pdfBytes));

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(await db.Paiements.ToListAsync());
    }

    [Fact]
    public async Task TicketEtPdf_EtudiantNeVoitQueLesSiensEtOrganisateurNePeutPasLesLire()
    {
        var (_, sortieId) = await CreerSortieAsync(0);
        var (proprietaire, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Etudiant, "Génie Informatique", "L1");
        var (autreEtudiant, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Etudiant, "Génie Civil", "L2");
        var (organisateur, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Organisateur, "Gestion des Marchés Publics", "M1");

        await proprietaire.PostAsJsonAsync("/api/reservations", new { sortieId });
        var ticket = Assert.Single((await LireJsonAsync(await proprietaire.GetAsync("/api/tickets/miennes"))).EnumerateArray().ToArray());
        var ticketId = ticket.GetProperty("id").GetInt32();

        Assert.Empty((await LireJsonAsync(await autreEtudiant.GetAsync("/api/tickets/miennes"))).EnumerateArray());
        Assert.Equal(HttpStatusCode.NotFound, (await autreEtudiant.GetAsync($"/api/tickets/{ticketId}/pdf")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await organisateur.GetAsync("/api/tickets/miennes")).StatusCode);
    }

    [Fact]
    public async Task OrganisateurFiltreLesTicketsParFiliereEtTelechargeLaListePdf()
    {
        var (organisateur, sortieId) = await CreerSortieAsync(0);
        var (etudiantGi, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Etudiant, "Génie Informatique", "L2");
        var (etudiantGc, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Etudiant, "Génie Civil", "L3");
        var (autreOrganisateur, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Organisateur, "Gestion des Marchés Publics", "M1");
        await etudiantGi.PostAsJsonAsync("/api/reservations", new { sortieId });
        await etudiantGc.PostAsJsonAsync("/api/reservations", new { sortieId });

        var tous = (await LireJsonAsync(await organisateur.GetAsync($"/api/sorties/{sortieId}/tickets"))).EnumerateArray().ToArray();
        Assert.Equal(2, tous.Length);
        Assert.Equal(new[] { "Génie Civil", "Génie Informatique" }, tous.Select(item => item.GetProperty("filiere").GetString()).Order().ToArray());

        var filiereUrl = Uri.EscapeDataString("Génie Informatique");
        var filtres = (await LireJsonAsync(await organisateur.GetAsync($"/api/sorties/{sortieId}/tickets?filiere={filiereUrl}"))).EnumerateArray().ToArray();
        Assert.Equal("Génie Informatique", Assert.Single(filtres).GetProperty("filiere").GetString());

        using var pdf = await organisateur.GetAsync($"/api/sorties/{sortieId}/tickets/pdf?filiere={filiereUrl}");
        Assert.Equal(HttpStatusCode.OK, pdf.StatusCode);
        Assert.Equal("application/pdf", pdf.Content.Headers.ContentType?.MediaType);
        Assert.Contains($"participants-sortie-{sortieId}-genie-informatique.pdf", pdf.Content.Headers.ContentDisposition?.FileName ?? "");
        var ticketNumero = filtres[0].GetProperty("numero").GetString()!;
        var pdfBytes = await pdf.Content.ReadAsByteArrayAsync();
        var pdfContent = Encoding.Latin1.GetString(pdfBytes);
        Assert.StartsWith("%PDF-1.4", pdfContent);
        Assert.Contains(PdfTexte(NumeroLisible(ticketNumero)), pdfContent);
        Assert.Equal(1, CompterOccurrences(pdfContent, PdfTexte("Prix de la sortie : 0 FCFA")));

        Assert.Equal(HttpStatusCode.NotFound,
            (await autreOrganisateur.GetAsync($"/api/sorties/{sortieId}/tickets")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await etudiantGi.GetAsync($"/api/sorties/{sortieId}/tickets")).StatusCode);
    }

    private async Task<(HttpClient Organisateur, int SortieId)> CreerSortieAsync(decimal prix)
    {
        var (client, _) = await UtilisateurConnecteAsync(RoleUtilisateur.Organisateur, "Gestion des Marchés Publics", "M1");
        var date = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(10), DateTimeKind.Utc);
        var response = await client.PostAsJsonAsync("/api/sorties", new
        {
            titre = "Visite du laboratoire",
            description = "Découverte des activités du laboratoire",
            typeSortie = "Visite",
            lieu = "Cotonou",
            dateSortie = date,
            heureDebut = new TimeOnly(9, 0),
            nombrePlaces = 10,
            publicConcerne = "Étudiants",
            prix,
            dateLimiteReservation = DateTime.UtcNow.AddDays(5)
        });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var sortieId = (await LireJsonAsync(response)).GetProperty("id").GetInt32();

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var sortie = await db.Sorties.SingleAsync(item => item.Id == sortieId);
        sortie.Statut = StatutSortie.Publiee;
        await db.SaveChangesAsync();
        return (client, sortieId);
    }

    private async Task<(HttpClient Client, Utilisateur Utilisateur)> UtilisateurConnecteAsync(
        RoleUtilisateur role, string filiere, string niveau)
    {
        var suffix = Guid.NewGuid().ToString("N");
        var utilisateur = new Utilisateur
        {
            Nom = "Dossou",
            Prenom = "Wilfrid",
            Matricule = $"MAT-{suffix[..10]}",
            Email = $"{suffix}@example.com",
            Filiere = filiere,
            Niveau = niveau,
            Role = role,
            DateCreation = DateTime.UtcNow
        };
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();
            utilisateur.MotDePasseHash = hasher.HashPassword(utilisateur, MotDePasse);
            db.Utilisateurs.Add(utilisateur);
            await db.SaveChangesAsync();
        }

        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        _clients.Add(client);
        var connexion = await client.PostAsJsonAsync("/api/auth/connexion", new
        {
            identifiant = utilisateur.Email,
            motDePasse = MotDePasse
        });
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
        return (client, utilisateur);
    }

    private static async Task<JsonElement> LireJsonAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.Clone();
    }

    private static string NumeroLisible(string numero)
    {
        var code = numero.Replace("-", "", StringComparison.Ordinal);
        return $"{code[..2]}-{code[2..6]}-{code[6..10]}-{code[10..14]}";
    }

    private static string PdfTexte(string texte) =>
        $"<{Convert.ToHexString(Encoding.Latin1.GetBytes(texte))}> Tj";

    private static int CompterOccurrences(string texte, string valeur)
    {
        var occurrences = 0;
        var index = 0;
        while ((index = texte.IndexOf(valeur, index, StringComparison.Ordinal)) >= 0)
        {
            occurrences++;
            index += valeur.Length;
        }

        return occurrences;
    }
}
