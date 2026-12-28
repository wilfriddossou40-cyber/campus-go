using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using CampusGo.API.Data;
using CampusGo.API.Models;
using CampusGo.API.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class ImageCouvertureSortiesTests : IDisposable
{
    private const string EndpointConnexion = "/api/auth/connexion";
    private const string EndpointSorties = "/api/sorties";
    private const string MotDePasse = "MotDePasse123!";

    private static readonly byte[] SignaturePng =
        [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D];

    private static readonly byte[] SignatureJpeg =
        [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01];

    private static readonly byte[] SignatureWebp =
        [0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50];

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

    private async Task<HttpClient> ConnecterAsync(string email, string matricule, RoleUtilisateur role = RoleUtilisateur.Organisateur)
    {
        await CreerUtilisateurAsync(role, email, matricule);
        var client = CreerClient();
        var response = await client.PostAsJsonAsync(
            EndpointConnexion, new { identifiant = email, motDePasse = MotDePasse });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    private static Dictionary<string, object?> RequeteSortie(string titre = "Visite du port")
    {
        var dateSortie = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(10), DateTimeKind.Utc);
        return new()
        {
            ["titre"] = titre,
            ["description"] = "Une sortie de découverte",
            ["typeSortie"] = "Visite d’entreprise",
            ["lieu"] = "Port autonome",
            ["dateSortie"] = dateSortie,
            ["heureDebut"] = new TimeOnly(9, 0),
            ["heureFin"] = new TimeOnly(17, 0),
            ["nombrePlaces"] = 30,
            ["publicConcerne"] = "Étudiants",
            ["prix"] = 0m,
            ["dateLimiteReservation"] = DateTime.UtcNow.AddDays(5)
        };
    }

    private static async Task<JsonElement> LireJsonAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.Clone();
    }

    private static async Task<int> CreerSortieAsync(HttpClient organisateur)
    {
        var response = await organisateur.PostAsJsonAsync(EndpointSorties, RequeteSortie());
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await LireJsonAsync(response)).GetProperty("id").GetInt32();
    }

    private static MultipartFormDataContent ContenuImage(
        byte[] octets,
        string typeContenu = "image/png",
        string nomFichier = "couverture.png")
    {
        var contenu = new MultipartFormDataContent();
        var fichier = new ByteArrayContent(octets);
        fichier.Headers.ContentType = new MediaTypeHeaderValue(typeContenu);
        contenu.Add(fichier, "fichier", nomFichier);
        return contenu;
    }

    private async Task<HttpResponseMessage> ImporterAsync(
        HttpClient client,
        int sortieId,
        byte[] octets,
        string typeContenu = "image/png")
    {
        using var contenu = ContenuImage(octets, typeContenu);
        return await client.PutAsync($"{EndpointSorties}/{sortieId}/image-couverture", contenu);
    }

    private string CheminPhysique(string cheminPublic) =>
        Path.Combine(_factory.RepertoireImages, Path.GetFileName(cheminPublic));

    [Fact]
    public async Task Import_ImagePng_ParProprietaire_Retourne200EtExposeDansGestionEtConsultationPublique()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);

        var response = await ImporterAsync(organisateur, sortieId, SignaturePng);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var racine = await LireJsonAsync(response);
        var cheminImage = racine.GetProperty("imageCouverture").GetString();
        Assert.NotNull(cheminImage);
        Assert.StartsWith("/uploads/sorties/", cheminImage);
        Assert.EndsWith(".png", cheminImage);
        Assert.True(File.Exists(CheminPhysique(cheminImage)));
        Assert.NotEqual(JsonValueKind.Null, racine.GetProperty("dateModification").ValueKind);

        var mesSorties = await organisateur.GetAsync($"{EndpointSorties}/mes-sorties");
        Assert.Equal(HttpStatusCode.OK, mesSorties.StatusCode);
        var sortieGestion = (await LireJsonAsync(mesSorties))
            .EnumerateArray()
            .Single(sortie => sortie.GetProperty("id").GetInt32() == sortieId);
        Assert.Equal(cheminImage, sortieGestion.GetProperty("imageCouverture").GetString());

        var publication = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/publier", null);
        Assert.Equal(HttpStatusCode.OK, publication.StatusCode);

        var detail = await CreerClient().GetAsync($"{EndpointSorties}/{sortieId}");
        Assert.Equal(HttpStatusCode.OK, detail.StatusCode);
        Assert.Equal(cheminImage, (await LireJsonAsync(detail)).GetProperty("imageCouverture").GetString());

        var liste = await CreerClient().GetAsync(EndpointSorties);
        Assert.Equal(HttpStatusCode.OK, liste.StatusCode);
        var sortiePublique = (await LireJsonAsync(liste))
            .EnumerateArray()
            .Single(sortie => sortie.GetProperty("id").GetInt32() == sortieId);
        Assert.Equal(cheminImage, sortiePublique.GetProperty("imageCouverture").GetString());

        var fichierStatique = await CreerClient().GetAsync(cheminImage);
        Assert.Equal(HttpStatusCode.OK, fichierStatique.StatusCode);
        Assert.Equal("image/png", fichierStatique.Content.Headers.ContentType?.MediaType);
    }

    [Theory]
    [InlineData("image/jpeg", ".jpg")]
    [InlineData("image/webp", ".webp")]
    public async Task Import_FormatsJpegEtWebp_AcceptesAvecExtensionDetectee(string typeContenu, string extension)
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var octets = typeContenu == "image/jpeg" ? SignatureJpeg : SignatureWebp;

        var response = await ImporterAsync(organisateur, sortieId, octets, typeContenu);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var chemin = (await LireJsonAsync(response)).GetProperty("imageCouverture").GetString();
        Assert.NotNull(chemin);
        Assert.EndsWith(extension, chemin);
        Assert.True(File.Exists(CheminPhysique(chemin)));
    }

    [Fact]
    public async Task Import_Remplacement_SupprimeAncienFichierEtConserveNouveau()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var premiere = await ImporterAsync(organisateur, sortieId, SignaturePng);
        var ancienChemin = (await LireJsonAsync(premiere)).GetProperty("imageCouverture").GetString()!;
        Assert.True(File.Exists(CheminPhysique(ancienChemin)));

        var seconde = await ImporterAsync(organisateur, sortieId, SignatureJpeg, "image/jpeg");

        Assert.Equal(HttpStatusCode.OK, seconde.StatusCode);
        var nouveauChemin = (await LireJsonAsync(seconde)).GetProperty("imageCouverture").GetString()!;
        Assert.NotEqual(ancienChemin, nouveauChemin);
        Assert.False(File.Exists(CheminPhysique(ancienChemin)));
        Assert.True(File.Exists(CheminPhysique(nouveauChemin)));
    }

    [Fact]
    public async Task Suppression_Image_RetireChampEtFichierEtResteIdempotente()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var import = await ImporterAsync(organisateur, sortieId, SignaturePng);
        var chemin = (await LireJsonAsync(import)).GetProperty("imageCouverture").GetString()!;
        Assert.True(File.Exists(CheminPhysique(chemin)));

        var suppression = await organisateur.DeleteAsync($"{EndpointSorties}/{sortieId}/image-couverture");

        Assert.Equal(HttpStatusCode.NoContent, suppression.StatusCode);
        Assert.False(File.Exists(CheminPhysique(chemin)));
        var mesSorties = await organisateur.GetAsync($"{EndpointSorties}/mes-sorties");
        var sortie = (await LireJsonAsync(mesSorties))
            .EnumerateArray()
            .Single(element => element.GetProperty("id").GetInt32() == sortieId);
        Assert.Equal(JsonValueKind.Null, sortie.GetProperty("imageCouverture").ValueKind);

        var secondeSuppression = await organisateur.DeleteAsync($"{EndpointSorties}/{sortieId}/image-couverture");
        Assert.Equal(HttpStatusCode.NoContent, secondeSuppression.StatusCode);
    }

    [Fact]
    public async Task Import_SansAuthentification_Retourne401()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var anonyme = CreerClient();

        var response = await ImporterAsync(anonyme, sortieId, SignaturePng);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Import_EtSuppression_ParEtudiant_Retournent403()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var etudiant = await ConnecterAsync(
            "etudiant@example.com", "ETU-2026-001", RoleUtilisateur.Etudiant);

        var import = await ImporterAsync(etudiant, sortieId, SignaturePng);
        var suppression = await etudiant.DeleteAsync($"{EndpointSorties}/{sortieId}/image-couverture");

        Assert.Equal(HttpStatusCode.Forbidden, import.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, suppression.StatusCode);
    }

    [Fact]
    public async Task Import_EtSuppression_ParAutreOrganisateur_Retournent403()
    {
        var proprietaire = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(proprietaire);
        var importInitial = await ImporterAsync(proprietaire, sortieId, SignaturePng);
        var cheminInitial = (await LireJsonAsync(importInitial)).GetProperty("imageCouverture").GetString()!;
        var autreOrganisateur = await ConnecterAsync("autre@example.com", "ORG-2026-002");

        var import = await ImporterAsync(autreOrganisateur, sortieId, SignatureJpeg, "image/jpeg");
        var suppression = await autreOrganisateur.DeleteAsync($"{EndpointSorties}/{sortieId}/image-couverture");

        Assert.Equal(HttpStatusCode.Forbidden, import.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, suppression.StatusCode);
        Assert.True(File.Exists(CheminPhysique(cheminInitial)));
    }

    [Fact]
    public async Task Import_EtSuppression_SortieIntrouvable_Retournent404()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");

        var import = await ImporterAsync(organisateur, 99999, SignaturePng);
        var suppression = await organisateur.DeleteAsync($"{EndpointSorties}/99999/image-couverture");

        Assert.Equal(HttpStatusCode.NotFound, import.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, suppression.StatusCode);
    }

    [Fact]
    public async Task Import_EtSuppression_SortieAnnulee_Retournent409SansModifierImage()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var importInitial = await ImporterAsync(organisateur, sortieId, SignaturePng);
        var cheminInitial = (await LireJsonAsync(importInitial)).GetProperty("imageCouverture").GetString()!;
        var annulation = await organisateur.PostAsync($"{EndpointSorties}/{sortieId}/annuler", null);
        Assert.Equal(HttpStatusCode.OK, annulation.StatusCode);

        var import = await ImporterAsync(organisateur, sortieId, SignatureJpeg, "image/jpeg");
        var suppression = await organisateur.DeleteAsync($"{EndpointSorties}/{sortieId}/image-couverture");

        Assert.Equal(HttpStatusCode.Conflict, import.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, suppression.StatusCode);
        Assert.True(File.Exists(CheminPhysique(cheminInitial)));

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var sortie = await db.Sorties.AsNoTracking().SingleAsync(element => element.Id == sortieId);
        Assert.Equal(cheminInitial, sortie.ImageCouverture);
    }

    [Fact]
    public async Task Import_FichierNonImageOuSignatureInvalide_Retourne400SansEnregistrer()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);

        using var fauxPng = ContenuImage(Encoding.UTF8.GetBytes("pas une image"), "image/png");
        var contenuInvalide = await organisateur.PutAsync(
            $"{EndpointSorties}/{sortieId}/image-couverture", fauxPng);

        using var signatureMismatch = ContenuImage(SignaturePng, "image/jpeg", "couverture.jpg");
        var contenuMismatch = await organisateur.PutAsync(
            $"{EndpointSorties}/{sortieId}/image-couverture", signatureMismatch);

        using var typeRefuse = ContenuImage(SignaturePng, "image/gif", "couverture.gif");
        var formatRefuse = await organisateur.PutAsync(
            $"{EndpointSorties}/{sortieId}/image-couverture", typeRefuse);

        Assert.Equal(HttpStatusCode.BadRequest, contenuInvalide.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, contenuMismatch.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, formatRefuse.StatusCode);
        var problem = await LireJsonAsync(contenuInvalide);
        Assert.True(problem.GetProperty("errors").TryGetProperty("fichier", out _));

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var sortie = await db.Sorties.AsNoTracking().SingleAsync(element => element.Id == sortieId);
        Assert.Null(sortie.ImageCouverture);
        Assert.True(!Directory.Exists(_factory.RepertoireImages)
            || !Directory.EnumerateFiles(_factory.RepertoireImages).Any());
    }

    [Fact]
    public async Task Import_FichierVideOuTropVolumineuxOuAbsent_Retourne400()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var tropGrand = new byte[StockageImagesSorties.TailleMaxOctets + 1];
        SignaturePng.CopyTo(tropGrand, 0);

        var vide = await ImporterAsync(organisateur, sortieId, []);
        var volumineux = await ImporterAsync(organisateur, sortieId, tropGrand);
        using var sansFichier = new MultipartFormDataContent();
        sansFichier.Add(new StringContent("aucun fichier"), "autre");
        var absent = await organisateur.PutAsync(
            $"{EndpointSorties}/{sortieId}/image-couverture", sansFichier);

        Assert.Equal(HttpStatusCode.BadRequest, vide.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, volumineux.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, absent.StatusCode);
    }

    [Fact]
    public async Task Suppression_SortieBrouillon_SupprimeAussiLeFichierImage()
    {
        var organisateur = await ConnecterAsync("organisateur@example.com", "ORG-2026-001");
        var sortieId = await CreerSortieAsync(organisateur);
        var import = await ImporterAsync(organisateur, sortieId, SignaturePng);
        var chemin = (await LireJsonAsync(import)).GetProperty("imageCouverture").GetString()!;
        Assert.True(File.Exists(CheminPhysique(chemin)));

        var suppression = await organisateur.DeleteAsync($"{EndpointSorties}/{sortieId}");

        Assert.Equal(HttpStatusCode.NoContent, suppression.StatusCode);
        Assert.False(File.Exists(CheminPhysique(chemin)));
    }
}
