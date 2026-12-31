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

public sealed class GestionProfilTests : IDisposable
{
    private const string EndpointInscription = "/api/etudiants/inscription";
    private const string EndpointConnexion = "/api/auth/connexion";
    private const string EndpointMoi = "/api/auth/moi";
    private const string EndpointChangementMotDePasse = "/api/auth/changer-mot-de-passe";
    private const string MotDePasse = "MotDePasse123!";
    private const string NouveauMotDePasse = "NouveauMotDePasse456!";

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

    private async Task<Utilisateur> CreerUtilisateurAsync(
        RoleUtilisateur role,
        string email,
        string matricule,
        string nom = "Dupont",
        string prenom = "Jean",
        string filiere = "Génie Informatique",
        string niveau = "L3")
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();

        var utilisateur = new Utilisateur
        {
            Nom = nom,
            Prenom = prenom,
            Matricule = matricule,
            Email = email.ToLowerInvariant(),
            Filiere = filiere,
            Niveau = niveau,
            Role = role,
            DateCreation = new DateTime(2026, 1, 15, 10, 0, 0, DateTimeKind.Utc)
        };
        utilisateur.MotDePasseHash = passwordHasher.HashPassword(utilisateur, MotDePasse);

        db.Utilisateurs.Add(utilisateur);
        await db.SaveChangesAsync();
        return utilisateur;
    }

    private async Task<HttpClient> ConnecterAsync(string identifiant, string motDePasse = MotDePasse)
    {
        var client = CreerClient();
        var response = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant, motDePasse });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    private async Task<Utilisateur> LireUtilisateurAsync(int id)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Utilisateurs.AsNoTracking().SingleAsync(utilisateur => utilisateur.Id == id);
    }

    private async Task<Utilisateur> LireUtilisateurParEmailAsync(string email)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        return await db.Utilisateurs.AsNoTracking().SingleAsync(utilisateur => utilisateur.Email == email);
    }

    private static Dictionary<string, object?> RequeteProfil() => new()
    {
        ["nom"] = "Martin",
        ["prenom"] = "Alice",
        ["email"] = "alice.martin@example.com",
        ["filiere"] = "Génie Civil",
        ["niveau"] = "M2"
    };

    private static Dictionary<string, object?> RequeteMotDePasse(
        string actuel = MotDePasse,
        string nouveau = NouveauMotDePasse,
        string confirmation = NouveauMotDePasse) => new()
    {
        ["motDePasseActuel"] = actuel,
        ["nouveauMotDePasse"] = nouveau,
        ["confirmationMotDePasse"] = confirmation
    };

    private static JsonElement LireProfilSansDonneesSensibles(string json)
    {
        using var document = JsonDocument.Parse(json);
        var racine = document.RootElement.Clone();

        Assert.Equal(
            new[] { "email", "filiere", "id", "matricule", "niveau", "nom", "prenom", "role" },
            racine.EnumerateObject().Select(propriete => propriete.Name).Order().ToArray());
        Assert.DoesNotContain("motDePasse", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("versionSession", json, StringComparison.OrdinalIgnoreCase);
        return racine;
    }

    private static async Task AssertAucunSecretDansLaReponseAsync(
        HttpResponseMessage response, params string[] secrets)
    {
        var corps = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("motDePasseHash", corps, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("passwordHash", corps, StringComparison.OrdinalIgnoreCase);
        foreach (var secret in secrets)
        {
            Assert.DoesNotContain(secret, corps);
            foreach (var valeur in response.Headers.Concat(response.Content.Headers)
                .SelectMany(entete => entete.Value))
            {
                Assert.DoesNotContain(secret, valeur);
            }
        }
    }

    private static string ExtraireCookieAuth(HttpResponseMessage response)
    {
        var setCookie = response.Headers.GetValues("Set-Cookie")
            .Single(valeur => valeur.StartsWith("CampusGo.Auth=", StringComparison.Ordinal));
        return setCookie.Split(';')[0];
    }

    private static async Task<HttpResponseMessage> EnvoyerAvecCookieAsync(
        HttpClient client, HttpMethod methode, string url, string cookie, object? corps = null)
    {
        using var requete = new HttpRequestMessage(methode, url);
        requete.Headers.Add("Cookie", cookie);
        if (corps is not null)
        {
            requete.Content = JsonContent.Create(corps);
        }

        return await client.SendAsync(requete);
    }

    [Fact]
    public async Task Consultation_EtudiantAuthentifie_RetourneSonProfilSansDonneesSensibles()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var autre = await CreerUtilisateurAsync(
            RoleUtilisateur.Organisateur, "autre@example.com", "ORG-2026-099", "Autre", "Paul");
        var client = await ConnecterAsync("jean.dupont@example.com");

        var response = await client.GetAsync($"{EndpointMoi}?id={autre.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        var racine = LireProfilSansDonneesSensibles(json);
        Assert.Equal(etudiant.Id, racine.GetProperty("id").GetInt32());
        Assert.NotEqual(autre.Id, racine.GetProperty("id").GetInt32());
        Assert.Equal("Dupont", racine.GetProperty("nom").GetString());
        Assert.Equal("Jean", racine.GetProperty("prenom").GetString());
        Assert.Equal("ETU-2026-001", racine.GetProperty("matricule").GetString());
        Assert.Equal("jean.dupont@example.com", racine.GetProperty("email").GetString());
        Assert.Equal("Génie Informatique", racine.GetProperty("filiere").GetString());
        Assert.Equal("L3", racine.GetProperty("niveau").GetString());
        Assert.Equal("Etudiant", racine.GetProperty("role").GetString());
        Assert.DoesNotContain(etudiant.MotDePasseHash, json);
        Assert.DoesNotContain(MotDePasse, json);
    }

    [Fact]
    public async Task Consultation_OrganisateurAuthentifie_RetourneSonProfilSansDonneesSensibles()
    {
        var organisateur = await CreerUtilisateurAsync(
            RoleUtilisateur.Organisateur,
            "paul.kossi@example.com",
            "ORG-2026-001",
            "Kossi",
            "Paul",
            "Gestion des Marchés Publics",
            "M1");
        var client = await ConnecterAsync("paul.kossi@example.com");

        var response = await client.GetAsync(EndpointMoi);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        var racine = LireProfilSansDonneesSensibles(json);
        Assert.Equal(organisateur.Id, racine.GetProperty("id").GetInt32());
        Assert.Equal("Kossi", racine.GetProperty("nom").GetString());
        Assert.Equal("Paul", racine.GetProperty("prenom").GetString());
        Assert.Equal("ORG-2026-001", racine.GetProperty("matricule").GetString());
        Assert.Equal("paul.kossi@example.com", racine.GetProperty("email").GetString());
        Assert.Equal("Gestion des Marchés Publics", racine.GetProperty("filiere").GetString());
        Assert.Equal("M1", racine.GetProperty("niveau").GetString());
        Assert.Equal("Organisateur", racine.GetProperty("role").GetString());
        Assert.DoesNotContain(organisateur.MotDePasseHash, json);
        Assert.DoesNotContain(MotDePasse, json);
    }

    [Fact]
    public async Task RoutesProfil_SansAuthentification_Retournent401SansRedirection()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var hashInitial = etudiant.MotDePasseHash;
        var client = CreerClient();

        var reponses = new[]
        {
            await client.GetAsync(EndpointMoi),
            await client.PutAsJsonAsync(EndpointMoi, RequeteProfil()),
            await client.PostAsJsonAsync(EndpointChangementMotDePasse, RequeteMotDePasse())
        };

        foreach (var response in reponses)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
            Assert.False(response.Headers.Contains("Location"));
        }

        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal("jean.dupont@example.com", apres.Email);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
    }

    [Fact]
    public async Task ModificationProfil_Etudiant_ChampsAutorises_MetAJourUniquementSonProfil()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var autre = await CreerUtilisateurAsync(
            RoleUtilisateur.Organisateur, "autre@example.com", "ORG-2026-099", "Autre", "Paul");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");
        var requete = RequeteProfil();
        requete["email"] = "Alice.Martin@Example.COM";

        var response = await client.PutAsJsonAsync($"{EndpointMoi}?id={autre.Id}", requete);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        var racine = LireProfilSansDonneesSensibles(json);
        Assert.Equal(etudiant.Id, racine.GetProperty("id").GetInt32());
        Assert.Equal("Martin", racine.GetProperty("nom").GetString());
        Assert.Equal("Alice", racine.GetProperty("prenom").GetString());
        Assert.Equal("alice.martin@example.com", racine.GetProperty("email").GetString());
        Assert.Equal("Génie Civil", racine.GetProperty("filiere").GetString());
        Assert.Equal("M2", racine.GetProperty("niveau").GetString());
        Assert.Equal("Etudiant", racine.GetProperty("role").GetString());
        Assert.Equal("ETU-2026-001", racine.GetProperty("matricule").GetString());

        var modifie = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal("Martin", modifie.Nom);
        Assert.Equal("Alice", modifie.Prenom);
        Assert.Equal("alice.martin@example.com", modifie.Email);
        Assert.Equal("Génie Civil", modifie.Filiere);
        Assert.Equal("M2", modifie.Niveau);
        Assert.Equal("ETU-2026-001", modifie.Matricule);
        Assert.Equal(RoleUtilisateur.Etudiant, modifie.Role);
        Assert.Equal(etudiant.DateCreation, modifie.DateCreation);
        Assert.Equal(hashInitial, modifie.MotDePasseHash);
        Assert.Equal(0, modifie.VersionSession);

        var autreApres = await LireUtilisateurAsync(autre.Id);
        Assert.Equal("autre@example.com", autreApres.Email);
        Assert.Equal("Autre", autreApres.Nom);
        Assert.Equal("Paul", autreApres.Prenom);

        var consultation = await client.GetAsync(EndpointMoi);
        Assert.Equal(HttpStatusCode.OK, consultation.StatusCode);
        var racineConsultation = LireProfilSansDonneesSensibles(
            await consultation.Content.ReadAsStringAsync());
        Assert.Equal("alice.martin@example.com", racineConsultation.GetProperty("email").GetString());
    }

    [Fact]
    public async Task ModificationProfil_Organisateur_PeutModifierSonProfil()
    {
        var organisateur = await CreerUtilisateurAsync(
            RoleUtilisateur.Organisateur, "paul.kossi@example.com", "ORG-2026-001", "Kossi", "Paul");
        var client = await ConnecterAsync("paul.kossi@example.com");

        var response = await client.PutAsJsonAsync(EndpointMoi, RequeteProfil());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = LireProfilSansDonneesSensibles(await response.Content.ReadAsStringAsync());
        Assert.Equal("Organisateur", racine.GetProperty("role").GetString());
        Assert.Equal("Martin", racine.GetProperty("nom").GetString());

        var modifie = await LireUtilisateurAsync(organisateur.Id);
        Assert.Equal("Martin", modifie.Nom);
        Assert.Equal(RoleUtilisateur.Organisateur, modifie.Role);
        Assert.Equal("ORG-2026-001", modifie.Matricule);
    }

    [Theory]
    [InlineData("Organisateur")]
    [InlineData("Admin")]
    public async Task ModificationProfil_RoleIdentifiantEtChampsSensiblesEnvoyesParClient_SontIgnores(
        string roleDemande)
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var autre = await CreerUtilisateurAsync(
            RoleUtilisateur.Organisateur, "autre@example.com", "ORG-2026-099", "Autre", "Paul");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");
        var requete = RequeteProfil();
        requete["id"] = autre.Id;
        requete["role"] = roleDemande;
        requete["matricule"] = "HACK-2026-001";
        requete["motDePasseHash"] = "hash-pirate";
        requete["motDePasse"] = "MotDePassePirate123!";
        requete["versionSession"] = 99;
        requete["dateCreation"] = new DateTime(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        var response = await client.PutAsJsonAsync(EndpointMoi, requete);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = LireProfilSansDonneesSensibles(await response.Content.ReadAsStringAsync());
        Assert.Equal(etudiant.Id, racine.GetProperty("id").GetInt32());
        Assert.Equal("Etudiant", racine.GetProperty("role").GetString());
        Assert.Equal("ETU-2026-001", racine.GetProperty("matricule").GetString());

        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal(RoleUtilisateur.Etudiant, apres.Role);
        Assert.Equal("ETU-2026-001", apres.Matricule);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
        Assert.Equal(etudiant.DateCreation, apres.DateCreation);

        var autreApres = await LireUtilisateurAsync(autre.Id);
        Assert.Equal(RoleUtilisateur.Organisateur, autreApres.Role);
        Assert.Equal("autre@example.com", autreApres.Email);
        Assert.Equal("Autre", autreApres.Nom);
    }

    [Fact]
    public async Task ModificationProfil_NePermetPasDeModifierLeProfilDUnAutreUtilisateur()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var autre = await CreerUtilisateurAsync(
            RoleUtilisateur.Organisateur, "autre@example.com", "ORG-2026-099", "Autre", "Paul");
        var hashAutre = autre.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");

        var response = await client.PutAsJsonAsync(
            $"{EndpointMoi}?id={autre.Id}&utilisateurId={autre.Id}",
            RequeteProfil());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = LireProfilSansDonneesSensibles(await response.Content.ReadAsStringAsync());
        Assert.Equal(etudiant.Id, racine.GetProperty("id").GetInt32());

        var autreApres = await LireUtilisateurAsync(autre.Id);
        Assert.Equal("Autre", autreApres.Nom);
        Assert.Equal("Paul", autreApres.Prenom);
        Assert.Equal("autre@example.com", autreApres.Email);
        Assert.Equal("ORG-2026-099", autreApres.Matricule);
        Assert.Equal(RoleUtilisateur.Organisateur, autreApres.Role);
        Assert.Equal(hashAutre, autreApres.MotDePasseHash);
        Assert.Equal(autre.DateCreation, autreApres.DateCreation);

        var etudiantApres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal("Martin", etudiantApres.Nom);
    }

    [Fact]
    public async Task ModificationProfil_EmailDejaUtilise_Retourne409EtNeModifieRien()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "occupe@example.com", "ETU-2026-002", "Occupé", "Marie");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");
        var requete = RequeteProfil();
        requete["email"] = "OCCUPE@EXAMPLE.COM";

        var response = await client.PutAsJsonAsync(EndpointMoi, requete);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        await AssertAucunSecretDansLaReponseAsync(response, hashInitial, MotDePasse);
        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal("jean.dupont@example.com", apres.Email);
        Assert.Equal("Dupont", apres.Nom);
        Assert.Equal("Jean", apres.Prenom);
        Assert.Equal("Génie Informatique", apres.Filiere);
        Assert.Equal("L3", apres.Niveau);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
    }

    [Theory]
    [InlineData("nom", "   ")]
    [InlineData("prenom", "")]
    [InlineData("email", "pas-un-email")]
    [InlineData("email", "   ")]
    [InlineData("filiere", "")]
    [InlineData("niveau", "   ")]
    public async Task ModificationProfil_DonneesInvalides_Retourne400EtNeModifieRien(
        string champ, string valeur)
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");
        var requete = RequeteProfil();
        requete[champ] = valeur;

        var response = await client.PutAsJsonAsync(EndpointMoi, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        await AssertAucunSecretDansLaReponseAsync(response, hashInitial, MotDePasse);
        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal("Dupont", apres.Nom);
        Assert.Equal("Jean", apres.Prenom);
        Assert.Equal("jean.dupont@example.com", apres.Email);
        Assert.Equal("Génie Informatique", apres.Filiere);
        Assert.Equal("L3", apres.Niveau);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
    }

    [Fact]
    public async Task ModificationProfil_ChampsTropLongs_Retourne400()
    {
        await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var client = await ConnecterAsync("jean.dupont@example.com");
        var requetes = new[]
        {
            RequeteProfil(),
            RequeteProfil(),
            RequeteProfil(),
            RequeteProfil(),
            RequeteProfil()
        };
        requetes[0]["nom"] = new string('a', 101);
        requetes[1]["prenom"] = new string('a', 101);
        requetes[2]["email"] = $"{new string('a', 140)}@example.com";
        requetes[3]["filiere"] = new string('a', 101);
        requetes[4]["niveau"] = new string('a', 51);

        foreach (var requete in requetes)
        {
            var response = await client.PutAsJsonAsync(EndpointMoi, requete);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        var apres = await LireUtilisateurParEmailAsync("jean.dupont@example.com");
        Assert.Equal("Dupont", apres.Nom);
        Assert.Equal("Génie Informatique", apres.Filiere);
    }

    [Fact]
    public async Task ModificationProfil_ChampsManquants_Retourne400()
    {
        await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var client = await ConnecterAsync("jean.dupont@example.com");

        foreach (var champ in new[] { "nom", "prenom", "email", "filiere", "niveau" })
        {
            var requete = RequeteProfil();
            requete.Remove(champ);

            var response = await client.PutAsJsonAsync(EndpointMoi, requete);

            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        var apres = await LireUtilisateurParEmailAsync("jean.dupont@example.com");
        Assert.Equal("Dupont", apres.Nom);
    }

    [Fact]
    public async Task ChangementMotDePasse_MotDePasseActuelCorrect_MetAJourHashSansRetournerDeSecret()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var ancienHash = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");

        var response = await client.PostAsJsonAsync(EndpointChangementMotDePasse, RequeteMotDePasse());

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(string.Empty, await response.Content.ReadAsStringAsync());

        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.NotEqual(ancienHash, apres.MotDePasseHash);
        Assert.NotEqual(NouveauMotDePasse, apres.MotDePasseHash);
        Assert.DoesNotContain(NouveauMotDePasse, apres.MotDePasseHash);
        Assert.Equal(1, apres.VersionSession);

        using (var scope = _factory.Services.CreateScope())
        {
            var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();
            Assert.NotEqual(
                PasswordVerificationResult.Failed,
                passwordHasher.VerifyHashedPassword(apres, apres.MotDePasseHash, NouveauMotDePasse));
            Assert.Equal(
                PasswordVerificationResult.Failed,
                passwordHasher.VerifyHashedPassword(apres, apres.MotDePasseHash, MotDePasse));
        }

        await AssertAucunSecretDansLaReponseAsync(
            response, ancienHash, apres.MotDePasseHash, MotDePasse, NouveauMotDePasse);
    }

    [Fact]
    public async Task ChangementMotDePasse_AncienMotDePasseRefuse_EtNouveauAccepte()
    {
        await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var client = await ConnecterAsync("jean.dupont@example.com");
        var changement = await client.PostAsJsonAsync(EndpointChangementMotDePasse, RequeteMotDePasse());
        Assert.Equal(HttpStatusCode.NoContent, changement.StatusCode);

        var clientAncien = CreerClient();
        var connexionAncienne = await clientAncien.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = "jean.dupont@example.com", motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.Unauthorized, connexionAncienne.StatusCode);
        Assert.False(connexionAncienne.Headers.Contains("Set-Cookie"));

        var clientNouveau = CreerClient();
        var connexionNouvelle = await clientNouveau.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = "jean.dupont@example.com", motDePasse = NouveauMotDePasse });
        Assert.Equal(HttpStatusCode.OK, connexionNouvelle.StatusCode);
        var racine = LireProfilSansDonneesSensibles(await connexionNouvelle.Content.ReadAsStringAsync());
        Assert.Equal("jean.dupont@example.com", racine.GetProperty("email").GetString());
    }

    [Fact]
    public async Task ChangementMotDePasse_InvalideLesAnciensCookies_EtGardeLaSessionCourante()
    {
        await CreerUtilisateurAsync(RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var client = CreerClient(handleCookies: false);

        var connexion = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = "jean.dupont@example.com", motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
        var ancienCookie = ExtraireCookieAuth(connexion);
        Assert.Equal(
            HttpStatusCode.OK,
            (await EnvoyerAvecCookieAsync(client, HttpMethod.Get, EndpointMoi, ancienCookie)).StatusCode);

        var changement = await EnvoyerAvecCookieAsync(
            client,
            HttpMethod.Post,
            EndpointChangementMotDePasse,
            ancienCookie,
            RequeteMotDePasse());

        Assert.Equal(HttpStatusCode.NoContent, changement.StatusCode);
        var nouveauCookie = ExtraireCookieAuth(changement);
        Assert.NotEqual(ancienCookie, nouveauCookie);

        var ancienCookieApres = await EnvoyerAvecCookieAsync(
            client, HttpMethod.Get, EndpointMoi, ancienCookie);
        Assert.Equal(HttpStatusCode.Unauthorized, ancienCookieApres.StatusCode);

        var nouveauCookieApres = await EnvoyerAvecCookieAsync(
            client, HttpMethod.Get, EndpointMoi, nouveauCookie);
        Assert.Equal(HttpStatusCode.OK, nouveauCookieApres.StatusCode);
    }

    [Fact]
    public async Task ChangementMotDePasse_MotDePasseActuelIncorrect_Retourne400EtConserveLeHash()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");

        var response = await client.PostAsJsonAsync(
            EndpointChangementMotDePasse,
            RequeteMotDePasse(actuel: "MauvaisMotDePasse123!"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        await AssertAucunSecretDansLaReponseAsync(
            response, hashInitial, "MauvaisMotDePasse123!", MotDePasse, NouveauMotDePasse);

        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(EndpointMoi)).StatusCode);
    }

    [Theory]
    [InlineData("motDePasseActuel", "")]
    [InlineData("motDePasseActuel", "   ")]
    [InlineData("nouveauMotDePasse", "")]
    [InlineData("nouveauMotDePasse", "   ")]
    [InlineData("nouveauMotDePasse", "Court1!")]
    [InlineData("confirmationMotDePasse", "")]
    [InlineData("confirmationMotDePasse", "AutreMotDePasse789!")]
    public async Task ChangementMotDePasse_DonneesInvalides_Retourne400EtConserveLeHash(
        string champ, string valeur)
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");
        var requete = RequeteMotDePasse();
        requete[champ] = valeur;

        var response = await client.PostAsJsonAsync(EndpointChangementMotDePasse, requete);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        await AssertAucunSecretDansLaReponseAsync(
            response, hashInitial, MotDePasse, NouveauMotDePasse);

        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
    }

    [Fact]
    public async Task ChangementMotDePasse_NouveauMotDePasseTropLong_Retourne400()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");
        var nouveauTropLong = new string('a', 129);

        var response = await client.PostAsJsonAsync(
            EndpointChangementMotDePasse,
            RequeteMotDePasse(nouveau: nouveauTropLong, confirmation: nouveauTropLong));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
    }

    [Fact]
    public async Task ChangementMotDePasse_ChampsManquants_Retourne400()
    {
        var etudiant = await CreerUtilisateurAsync(
            RoleUtilisateur.Etudiant, "jean.dupont@example.com", "ETU-2026-001");
        var hashInitial = etudiant.MotDePasseHash;
        var client = await ConnecterAsync("jean.dupont@example.com");

        foreach (var champ in new[] { "motDePasseActuel", "nouveauMotDePasse", "confirmationMotDePasse" })
        {
            var requete = RequeteMotDePasse();
            requete.Remove(champ);

            var response = await client.PostAsJsonAsync(EndpointChangementMotDePasse, requete);

            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        var apres = await LireUtilisateurAsync(etudiant.Id);
        Assert.Equal(hashInitial, apres.MotDePasseHash);
        Assert.Equal(0, apres.VersionSession);
    }

    [Fact]
    public async Task Inscription_EtConnexion_RestentFonctionnellesApresAjoutDuProfil()
    {
        var client = CreerClient();
        var inscription = await client.PostAsJsonAsync(EndpointInscription, new
        {
            nom = "Dupont",
            prenom = "Jean",
            matricule = "ETU-2026-050",
            email = "nouveau.etudiant@example.com",
            filiere = "Génie Informatique",
            niveau = "L3",
            motDePasse = MotDePasse
        });
        Assert.Equal(HttpStatusCode.Created, inscription.StatusCode);

        var connexion = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = "ETU-2026-050", motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);

        var moi = await client.GetAsync(EndpointMoi);
        Assert.Equal(HttpStatusCode.OK, moi.StatusCode);
        var racine = LireProfilSansDonneesSensibles(await moi.Content.ReadAsStringAsync());
        Assert.Equal("nouveau.etudiant@example.com", racine.GetProperty("email").GetString());
    }
}
