using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CampusGo.API.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class ConnexionDeconnexionTests : IDisposable
{
    private const string EndpointInscription = "/api/etudiants/inscription";
    private const string EndpointConnexion = "/api/auth/connexion";
    private const string EndpointDeconnexion = "/api/auth/deconnexion";
    private const string EndpointMoi = "/api/auth/moi";
    private const string Email = "jean.dupont@example.com";
    private const string Matricule = "ETU-2026-001";
    private const string MotDePasse = "MotDePasse123!";

    private readonly CampusGoApiFactory _factory = new();
    private readonly HttpClient _client;

    public ConnexionDeconnexionTests()
    {
        _client = _factory.CreateClient();
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private static Dictionary<string, object?> RequeteInscription() => new()
    {
        ["nom"] = "Dupont",
        ["prenom"] = "Jean",
        ["matricule"] = Matricule,
        ["email"] = Email,
        ["filiere"] = "Génie Informatique",
        ["niveau"] = "L3",
        ["motDePasse"] = MotDePasse
    };

    private static Dictionary<string, object?> RequeteConnexion(string identifiant, string motDePasse = MotDePasse) => new()
    {
        ["identifiant"] = identifiant,
        ["motDePasse"] = motDePasse
    };

    private async Task InscrireEtudiantAsync()
    {
        var response = await _client.PostAsJsonAsync(EndpointInscription, RequeteInscription());
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    private async Task<HttpResponseMessage> ConnecterAsync(string identifiant = Email, string motDePasse = MotDePasse) =>
        await _client.PostAsJsonAsync(EndpointConnexion, RequeteConnexion(identifiant, motDePasse));

    private async Task<int> LireVersionSessionAsync(int id)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Utilisateurs
            .Where(utilisateur => utilisateur.Id == id)
            .Select(utilisateur => utilisateur.VersionSession)
            .SingleAsync();
    }

    private static async Task<HttpResponseMessage> EnvoyerAvecCookieAsync(
        HttpClient client, HttpMethod methode, string url, string cookie)
    {
        using var requete = new HttpRequestMessage(methode, url);
        requete.Headers.Add("Cookie", cookie);
        return await client.SendAsync(requete);
    }

    [Theory]
    [InlineData("jean.dupont@example.com")]
    [InlineData("JEAN.DUPONT@EXAMPLE.COM")]
    [InlineData("ETU-2026-001")]
    [InlineData("etu-2026-001")]
    [InlineData("  etu-2026-001  ")]
    public async Task Connexion_AvecEmailOuMatricule_Retourne200EtUnCookie(string identifiant)
    {
        await InscrireEtudiantAsync();

        var response = await ConnecterAsync(identifiant);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var cookie = response.Headers.GetValues("Set-Cookie")
            .Single(valeur => valeur.StartsWith("CampusGo.Auth="));
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=lax", cookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Connexion_RetourneLesInformationsEtLeRoleSansDonneesSensibles()
    {
        await InscrireEtudiantAsync();

        var response = await ConnecterAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var json = await response.Content.ReadAsStringAsync();
        using var document = JsonDocument.Parse(json);
        var racine = document.RootElement;

        var id = racine.GetProperty("id").GetInt32();
        Assert.True(id > 0);
        Assert.Equal("Dupont", racine.GetProperty("nom").GetString());
        Assert.Equal("Jean", racine.GetProperty("prenom").GetString());
        Assert.Equal(Matricule, racine.GetProperty("matricule").GetString());
        Assert.Equal(Email, racine.GetProperty("email").GetString());
        Assert.Equal("Génie Informatique", racine.GetProperty("filiere").GetString());
        Assert.Equal("L3", racine.GetProperty("niveau").GetString());
        Assert.Equal("Etudiant", racine.GetProperty("role").GetString());
        Assert.False(racine.TryGetProperty("motDePasseHash", out _));
        Assert.False(racine.TryGetProperty("versionSession", out _));
        Assert.DoesNotContain("motDePasse", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(MotDePasse, json);

        var cookie = response.Headers.GetValues("Set-Cookie")
            .Single(valeur => valeur.StartsWith("CampusGo.Auth="));
        Assert.DoesNotContain(MotDePasse, cookie);
        Assert.DoesNotContain(Email, cookie, StringComparison.OrdinalIgnoreCase);

        var moi = await _client.GetAsync(EndpointMoi);
        Assert.Equal(HttpStatusCode.OK, moi.StatusCode);
        var jsonMoi = await moi.Content.ReadAsStringAsync();
        using var documentMoi = JsonDocument.Parse(jsonMoi);
        Assert.Equal(id, documentMoi.RootElement.GetProperty("id").GetInt32());
        Assert.Equal("Etudiant", documentMoi.RootElement.GetProperty("role").GetString());
        Assert.DoesNotContain("motDePasse", jsonMoi, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Connexion_MotDePasseIncorrect_Retourne401SansCookie()
    {
        await InscrireEtudiantAsync();

        var response = await ConnecterAsync(Email, "MauvaisMotDePasse123!");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.False(response.Headers.Contains("Set-Cookie"));
        var json = await response.Content.ReadAsStringAsync();
        Assert.Contains("L'identifiant ou le mot de passe est incorrect.", json);
        Assert.DoesNotContain("motDePasseHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync(EndpointMoi)).StatusCode);
    }

    [Fact]
    public async Task Connexion_CompteInexistant_Retourne401AvecLeMemeMessage()
    {
        var response = await ConnecterAsync("inconnu@example.com", MotDePasse);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.False(response.Headers.Contains("Set-Cookie"));
        var json = await response.Content.ReadAsStringAsync();
        Assert.Contains("L'identifiant ou le mot de passe est incorrect.", json);
    }

    [Theory]
    [InlineData("identifiant")]
    [InlineData("motDePasse")]
    public async Task Connexion_ChampObligatoireManquant_Retourne400(string champManquant)
    {
        var requete = RequeteConnexion(Email);
        requete.Remove(champManquant);

        var response = await _client.PostAsJsonAsync(EndpointConnexion, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("identifiant", "")]
    [InlineData("identifiant", "   ")]
    [InlineData("motDePasse", "")]
    [InlineData("motDePasse", "   ")]
    public async Task Connexion_ChampsVides_Retourne400(string champ, string valeur)
    {
        var requete = RequeteConnexion(Email);
        requete[champ] = valeur;

        var response = await _client.PostAsJsonAsync(EndpointConnexion, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Connexion_RoleFourniParClient_EstIgnore()
    {
        await InscrireEtudiantAsync();
        var requete = RequeteConnexion(Email);
        requete["role"] = "Organisateur";

        var response = await _client.PostAsJsonAsync(EndpointConnexion, requete);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        using var document = JsonDocument.Parse(json);
        Assert.Equal("Etudiant", document.RootElement.GetProperty("role").GetString());

        var moi = await _client.GetAsync(EndpointMoi);
        var jsonMoi = await moi.Content.ReadAsStringAsync();
        using var documentMoi = JsonDocument.Parse(jsonMoi);
        Assert.Equal("Etudiant", documentMoi.RootElement.GetProperty("role").GetString());
    }

    [Fact]
    public async Task Moi_SansSession_Retourne401SansRedirection()
    {
        var response = await _client.GetAsync(EndpointMoi);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Deconnexion_SupprimeLeCookieEtRefuseLesRequetesSuivantes()
    {
        await InscrireEtudiantAsync();
        var connexion = await ConnecterAsync();
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);

        var json = await connexion.Content.ReadAsStringAsync();
        using var document = JsonDocument.Parse(json);
        var id = document.RootElement.GetProperty("id").GetInt32();
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync(EndpointMoi)).StatusCode);

        var deconnexion = await _client.PostAsync(EndpointDeconnexion, null);

        Assert.Equal(HttpStatusCode.NoContent, deconnexion.StatusCode);
        var cookieSupprime = deconnexion.Headers.GetValues("Set-Cookie")
            .Single(valeur => valeur.StartsWith("CampusGo.Auth="));
        Assert.Contains("expires=Thu, 01 Jan 1970", cookieSupprime, StringComparison.OrdinalIgnoreCase);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync(EndpointMoi)).StatusCode);
        Assert.Equal(1, await LireVersionSessionAsync(id));
    }

    [Fact]
    public async Task Deconnexion_SansSession_Retourne204()
    {
        var response = await _client.PostAsync(EndpointDeconnexion, null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task Deconnexion_InvalideCoteServeurUneCopieDeLAncienCookie()
    {
        await InscrireEtudiantAsync();
        using var clientSansCookies = _factory.CreateClient(
            new WebApplicationFactoryClientOptions { HandleCookies = false });

        var connexion = await clientSansCookies.PostAsJsonAsync(EndpointConnexion, RequeteConnexion(Email));
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
        var ancienCookie = connexion.Headers.GetValues("Set-Cookie")
            .Single(valeur => valeur.StartsWith("CampusGo.Auth="))
            .Split(';')[0];

        var moiAvant = await EnvoyerAvecCookieAsync(clientSansCookies, HttpMethod.Get, EndpointMoi, ancienCookie);
        Assert.Equal(HttpStatusCode.OK, moiAvant.StatusCode);

        var deconnexion = await EnvoyerAvecCookieAsync(clientSansCookies, HttpMethod.Post, EndpointDeconnexion, ancienCookie);
        Assert.Equal(HttpStatusCode.NoContent, deconnexion.StatusCode);

        var moiApres = await EnvoyerAvecCookieAsync(clientSansCookies, HttpMethod.Get, EndpointMoi, ancienCookie);
        Assert.Equal(HttpStatusCode.Unauthorized, moiApres.StatusCode);

        var reconnexion = await clientSansCookies.PostAsJsonAsync(EndpointConnexion, RequeteConnexion(Email));
        Assert.Equal(HttpStatusCode.OK, reconnexion.StatusCode);
        var nouveauCookie = reconnexion.Headers.GetValues("Set-Cookie")
            .Single(valeur => valeur.StartsWith("CampusGo.Auth="))
            .Split(';')[0];
        Assert.NotEqual(ancienCookie, nouveauCookie);

        var moiReconnecte = await EnvoyerAvecCookieAsync(clientSansCookies, HttpMethod.Get, EndpointMoi, nouveauCookie);
        Assert.Equal(HttpStatusCode.OK, moiReconnecte.StatusCode);
    }
}
