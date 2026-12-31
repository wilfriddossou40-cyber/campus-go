using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class CatalogueFilieresTests : IDisposable
{
    private const string MotDePasse = "MotDePasse123!";

    private static readonly string[] FilieresAttendues =
    [
        "Génie Informatique",
        "Génie Civil",
        "Entrepreneuriat et Gestion des Projets",
        "Gestion des Marchés Publics",
        "Génie Topographique"
    ];

    private readonly CampusGoApiFactory _factory = new();
    private readonly HttpClient _client;

    public CatalogueFilieresTests()
    {
        _client = _factory.CreateClient();
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    [Fact]
    public async Task OptionsInscription_ExposeLesCinqFilieresISGGAvecLeursLibellesComplets()
    {
        var response = await _client.GetAsync("/api/etudiants/options-inscription");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var filieres = document.RootElement.GetProperty("filieres")
            .EnumerateArray()
            .Select(element => element.GetString())
            .ToArray();

        Assert.Equal(FilieresAttendues, filieres);
        Assert.Equal(FilieresAttendues.Length, filieres.Distinct(StringComparer.Ordinal).Count());
    }

    [Theory]
    [InlineData("Génie Informatique")]
    [InlineData("Génie Civil")]
    [InlineData("Entrepreneuriat et Gestion des Projets")]
    [InlineData("Gestion des Marchés Publics")]
    [InlineData("Génie Topographique")]
    public async Task Inscription_ChaqueFiliereISGG_EstAcceptee(string filiere)
    {
        var suffixe = Guid.NewGuid().ToString("N")[..10];
        var email = $"etudiant-{suffixe}@example.com";
        var response = await _client.PostAsJsonAsync("/api/etudiants/inscription", new
        {
            nom = "Dupont",
            prenom = "Jean",
            matricule = $"ETU-{suffixe}",
            email,
            filiere,
            niveau = "L3",
            motDePasse = MotDePasse
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(filiere, document.RootElement.GetProperty("filiere").GetString());

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var utilisateur = await db.Utilisateurs.SingleAsync(item => item.Email == email);
        Assert.Equal(filiere, utilisateur.Filiere);
    }

    [Theory]
    [InlineData("Informatique")]
    [InlineData("Génie logiciel")]
    [InlineData("GI")]
    [InlineData("Génie Électrique")]
    public async Task Inscription_FiliereHorsCatalogue_Retourne400(string filiere)
    {
        var response = await _client.PostAsJsonAsync("/api/etudiants/inscription", new
        {
            nom = "Dupont",
            prenom = "Jean",
            matricule = "ETU-2026-099",
            email = "filiere.invalide@example.com",
            filiere,
            niveau = "L3",
            motDePasse = MotDePasse
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Utilisateurs);
    }

    [Fact]
    public async Task Inscription_FiliereAvecCasseEtEspaces_EstNormalisee()
    {
        var response = await _client.PostAsJsonAsync("/api/etudiants/inscription", new
        {
            nom = "Dupont",
            prenom = "Jean",
            matricule = "ETU-2026-098",
            email = "génie.civil@example.com",
            filiere = "  génie civil  ",
            niveau = "L3",
            motDePasse = MotDePasse
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("Génie Civil", document.RootElement.GetProperty("filiere").GetString());
    }

    [Fact]
    public async Task CompteExistantAvecAncienneValeurDeFiliere_ResteConnectable()
    {
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();
            var utilisateur = new Utilisateur
            {
                Nom = "Dupont",
                Prenom = "Jean",
                Matricule = "ETU-2026-097",
                Email = "ancien.etudiant@example.com",
                Filiere = "Informatique",
                Niveau = "L3",
                Role = RoleUtilisateur.Etudiant,
                DateCreation = DateTime.UtcNow
            };
            utilisateur.MotDePasseHash = hasher.HashPassword(utilisateur, MotDePasse);
            db.Utilisateurs.Add(utilisateur);
            await db.SaveChangesAsync();
        }

        var response = await _client.PostAsJsonAsync("/api/auth/connexion", new
        {
            identifiant = "ancien.etudiant@example.com",
            motDePasse = MotDePasse
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("Informatique", document.RootElement.GetProperty("filiere").GetString());
    }
}
