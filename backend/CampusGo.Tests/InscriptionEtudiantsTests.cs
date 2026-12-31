using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class InscriptionEtudiantsTests : IDisposable
{
    private const string Endpoint = "/api/etudiants/inscription";
    private const string MotDePasse = "MotDePasse123!";

    private readonly CampusGoApiFactory _factory = new();
    private readonly HttpClient _client;

    public InscriptionEtudiantsTests()
    {
        _client = _factory.CreateClient();
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private static Dictionary<string, object?> RequeteValide() => new()
    {
        ["nom"] = "Dupont",
        ["prenom"] = "Jean",
        ["matricule"] = "ETU-2026-001",
        ["email"] = "jean.dupont@example.com",
        ["filiere"] = "Génie Informatique",
        ["niveau"] = "L3",
        ["motDePasse"] = MotDePasse
    };

    private async Task<Utilisateur?> LireUtilisateurAsync(string email)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Utilisateurs.SingleOrDefaultAsync(u => u.Email == email);
    }

    [Fact]
    public async Task Inscription_Valide_Retourne201SansExposerLeMotDePasse()
    {
        var response = await _client.PostAsJsonAsync(Endpoint, RequeteValide());

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var json = await response.Content.ReadAsStringAsync();
        using var document = JsonDocument.Parse(json);
        var racine = document.RootElement;

        Assert.True(racine.GetProperty("id").GetInt32() > 0);
        Assert.Equal("Dupont", racine.GetProperty("nom").GetString());
        Assert.Equal("Jean", racine.GetProperty("prenom").GetString());
        Assert.Equal("ETU-2026-001", racine.GetProperty("matricule").GetString());
        Assert.Equal("jean.dupont@example.com", racine.GetProperty("email").GetString());
        Assert.Equal("Génie Informatique", racine.GetProperty("filiere").GetString());
        Assert.Equal("L3", racine.GetProperty("niveau").GetString());
        Assert.Equal("Etudiant", racine.GetProperty("role").GetString());
        Assert.False(racine.TryGetProperty("motDePasseHash", out _));
        Assert.DoesNotContain("motDePasseHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(MotDePasse, json);
    }

    [Fact]
    public async Task Inscription_Valide_EnregistreLeMotDePasseHashe()
    {
        var response = await _client.PostAsJsonAsync(Endpoint, RequeteValide());

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var utilisateur = await LireUtilisateurAsync("jean.dupont@example.com");

        Assert.NotNull(utilisateur);
        Assert.NotEqual(MotDePasse, utilisateur.MotDePasseHash);
        Assert.DoesNotContain(MotDePasse, utilisateur.MotDePasseHash);
        Assert.Equal(RoleUtilisateur.Etudiant, utilisateur.Role);
        Assert.Equal("ETU-2026-001", utilisateur.Matricule);
        Assert.Equal("Génie Informatique", utilisateur.Filiere);
        Assert.Equal("L3", utilisateur.Niveau);

        var verification = new PasswordHasher<Utilisateur>()
            .VerifyHashedPassword(utilisateur, utilisateur.MotDePasseHash, MotDePasse);
        Assert.NotEqual(PasswordVerificationResult.Failed, verification);
    }

    [Theory]
    [InlineData("nom")]
    [InlineData("prenom")]
    [InlineData("matricule")]
    [InlineData("email")]
    [InlineData("filiere")]
    [InlineData("niveau")]
    [InlineData("motDePasse")]
    public async Task Inscription_ChampObligatoireManquant_Retourne400(string champManquant)
    {
        var requete = RequeteValide();
        requete.Remove(champManquant);

        var response = await _client.PostAsJsonAsync(Endpoint, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Empty(db.Utilisateurs);
    }

    [Fact]
    public async Task Inscription_EmailInvalide_Retourne400()
    {
        var requete = RequeteValide();
        requete["email"] = "pas-un-email";

        var response = await _client.PostAsJsonAsync(Endpoint, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Inscription_MotDePasseTropCourt_Retourne400()
    {
        var requete = RequeteValide();
        requete["motDePasse"] = "court";

        var response = await _client.PostAsJsonAsync(Endpoint, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Inscription_ChampVide_Retourne400()
    {
        var requete = RequeteValide();
        requete["nom"] = "   ";

        var response = await _client.PostAsJsonAsync(Endpoint, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Inscription_CorpsVide_Retourne400()
    {
        using var contenu = new StringContent(string.Empty, Encoding.UTF8, "application/json");

        var response = await _client.PostAsync(Endpoint, contenu);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Inscription_MatriculeDejaUtilise_Retourne409()
    {
        var premier = await _client.PostAsJsonAsync(Endpoint, RequeteValide());
        Assert.Equal(HttpStatusCode.Created, premier.StatusCode);

        var deuxieme = RequeteValide();
        deuxieme["email"] = "autre.etudiant@example.com";

        var response = await _client.PostAsJsonAsync(Endpoint, deuxieme);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Equal(1, await db.Utilisateurs.CountAsync());
    }

    [Fact]
    public async Task Inscription_MatriculeDejaUtiliseAvecCasseDifferente_Retourne409()
    {
        var premier = await _client.PostAsJsonAsync(Endpoint, RequeteValide());
        Assert.Equal(HttpStatusCode.Created, premier.StatusCode);

        var deuxieme = RequeteValide();
        deuxieme["email"] = "autre.etudiant@example.com";
        deuxieme["matricule"] = "etu-2026-001";

        var response = await _client.PostAsJsonAsync(Endpoint, deuxieme);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Inscription_EmailDejaUtilise_Retourne409()
    {
        var premier = await _client.PostAsJsonAsync(Endpoint, RequeteValide());
        Assert.Equal(HttpStatusCode.Created, premier.StatusCode);

        var deuxieme = RequeteValide();
        deuxieme["matricule"] = "ETU-2026-002";

        var response = await _client.PostAsJsonAsync(Endpoint, deuxieme);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        Assert.Equal(1, await db.Utilisateurs.CountAsync());
    }

    [Fact]
    public async Task Inscription_EmailDejaUtiliseAvecCasseDifferente_Retourne409()
    {
        var premier = await _client.PostAsJsonAsync(Endpoint, RequeteValide());
        Assert.Equal(HttpStatusCode.Created, premier.StatusCode);

        var deuxieme = RequeteValide();
        deuxieme["matricule"] = "ETU-2026-002";
        deuxieme["email"] = "JEAN.DUPONT@EXAMPLE.COM";

        var response = await _client.PostAsJsonAsync(Endpoint, deuxieme);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Inscription_RoleFourniParClient_EstIgnore()
    {
        var requete = RequeteValide();
        requete["role"] = "Organisateur";

        var response = await _client.PostAsJsonAsync(Endpoint, requete);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var utilisateur = await LireUtilisateurAsync("jean.dupont@example.com");
        Assert.NotNull(utilisateur);
        Assert.Equal(RoleUtilisateur.Etudiant, utilisateur.Role);
    }

    [Fact]
    public void Modele_Utilisateur_AUnIndexUniqueSurEmailEtMatricule()
    {
        var options = new DbContextOptionsBuilder<CampusGoDbContext>()
            .UseNpgsql("Host=localhost;Database=CampusGoTests;Username=test;Password=test")
            .Options;
        using var db = new CampusGoDbContext(options);

        var entite = db.Model.FindEntityType(typeof(Utilisateur));

        Assert.NotNull(entite);
        var indexUniques = entite.GetIndexes().Where(index => index.IsUnique).ToList();
        Assert.Contains(indexUniques, index =>
            index.Properties.Single().Name == nameof(Utilisateur.Email));
        Assert.Contains(indexUniques, index =>
            index.Properties.Single().Name == nameof(Utilisateur.Matricule));
    }
}
