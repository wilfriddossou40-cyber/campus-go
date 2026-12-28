using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

namespace CampusGo.API.Services;

public interface IStockageImagesSorties
{
    string DossierRacine { get; }

    void PreparerDossier();

    Task<ResultatImageCouverture> EnregistrerAsync(
        IFormFile? fichier,
        CancellationToken cancellationToken = default);

    Task SupprimerAsync(string? cheminPublic);
}

public sealed record ResultatImageCouverture(bool Succes, string? CheminPublic, string? Erreur)
{
    public static ResultatImageCouverture Ok(string cheminPublic) => new(true, cheminPublic, null);

    public static ResultatImageCouverture Echec(string erreur) => new(false, null, erreur);
}

public sealed class StockageImagesSorties : IStockageImagesSorties
{
    public const long TailleMaxOctets = 5 * 1024 * 1024;
    public const string PrefixePublic = "/uploads/sorties/";

    private static readonly byte[] SignaturePng =
        [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    private static readonly IReadOnlyDictionary<string, string> ExtensionsParType =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["image/jpeg"] = ".jpg",
            ["image/png"] = ".png",
            ["image/webp"] = ".webp",
        };

    public string DossierRacine { get; }

    public StockageImagesSorties(IWebHostEnvironment environnement, IConfiguration configuration)
    {
        var repertoireConfigure = configuration["Stockage:RepertoireImages"];
        if (!string.IsNullOrWhiteSpace(repertoireConfigure))
        {
            var chemin = repertoireConfigure.Trim();
            DossierRacine = Path.GetFullPath(Path.IsPathRooted(chemin)
                ? chemin
                : Path.Combine(environnement.ContentRootPath, chemin));
            return;
        }

        var racineWeb = string.IsNullOrWhiteSpace(environnement.WebRootPath)
            ? Path.Combine(environnement.ContentRootPath, "wwwroot")
            : environnement.WebRootPath;
        DossierRacine = Path.GetFullPath(Path.Combine(racineWeb, "uploads", "sorties"));
    }

    public void PreparerDossier() => Directory.CreateDirectory(DossierRacine);

    public async Task<ResultatImageCouverture> EnregistrerAsync(
        IFormFile? fichier,
        CancellationToken cancellationToken = default)
    {
        if (fichier is null)
        {
            return ResultatImageCouverture.Echec("Le fichier image est obligatoire.");
        }

        if (fichier.Length <= 0)
        {
            return ResultatImageCouverture.Echec("Le fichier image est vide.");
        }

        if (fichier.Length > TailleMaxOctets)
        {
            return ResultatImageCouverture.Echec("L’image ne doit pas dépasser 5 Mo.");
        }

        var typeContenu = fichier.ContentType?.Split(';', 2)[0].Trim();
        if (string.IsNullOrWhiteSpace(typeContenu)
            || !ExtensionsParType.TryGetValue(typeContenu, out var extensionDeclaree))
        {
            return ResultatImageCouverture.Echec(
                "Format d’image non pris en charge. Utilisez une image JPEG, PNG ou WebP.");
        }

        var signature = await LireSignatureAsync(fichier, cancellationToken);
        var extensionDetectee = DetecterExtension(signature);
        if (extensionDetectee is null)
        {
            return ResultatImageCouverture.Echec(
                "Le fichier fourni n’est pas une image JPEG, PNG ou WebP valide.");
        }

        if (!string.Equals(extensionDeclaree, extensionDetectee, StringComparison.OrdinalIgnoreCase))
        {
            return ResultatImageCouverture.Echec(
                "Le contenu du fichier ne correspond pas au format déclaré.");
        }

        PreparerDossier();
        var nomFichier = $"{Guid.NewGuid():N}{extensionDetectee}";
        var cheminPhysique = Path.Combine(DossierRacine, nomFichier);
        try
        {
            await using (var source = fichier.OpenReadStream())
            await using (var destination = new FileStream(
                cheminPhysique,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None,
                bufferSize: 81920,
                useAsync: true))
            {
                await source.CopyToAsync(destination, cancellationToken);
            }
        }
        catch
        {
            if (File.Exists(cheminPhysique))
            {
                File.Delete(cheminPhysique);
            }

            throw;
        }

        return ResultatImageCouverture.Ok($"{PrefixePublic}{nomFichier}");
    }

    public Task SupprimerAsync(string? cheminPublic)
    {
        if (string.IsNullOrWhiteSpace(cheminPublic)
            || !cheminPublic.StartsWith(PrefixePublic, StringComparison.OrdinalIgnoreCase))
        {
            return Task.CompletedTask;
        }

        var nomFichier = Path.GetFileName(cheminPublic);
        if (string.IsNullOrWhiteSpace(nomFichier))
        {
            return Task.CompletedTask;
        }

        var cheminPhysique = Path.Combine(DossierRacine, nomFichier);
        try
        {
            if (File.Exists(cheminPhysique))
            {
                File.Delete(cheminPhysique);
            }
        }
        catch (IOException)
        {
            // Un fichier déjà supprimé ou verrouillé ne doit pas faire échouer la requête.
        }
        catch (UnauthorizedAccessException)
        {
            // Même comportement : le nettoyage physique reste au mieux.
        }

        return Task.CompletedTask;
    }

    private static async Task<byte[]> LireSignatureAsync(
        IFormFile fichier,
        CancellationToken cancellationToken)
    {
        var tampon = new byte[12];
        await using var flux = fichier.OpenReadStream();
        var lus = 0;
        while (lus < tampon.Length)
        {
            var nombreLus = await flux.ReadAsync(
                tampon.AsMemory(lus, tampon.Length - lus),
                cancellationToken);
            if (nombreLus == 0)
            {
                break;
            }

            lus += nombreLus;
        }

        return lus == tampon.Length ? tampon : tampon[..lus];
    }

    private static string? DetecterExtension(byte[] signature)
    {
        if (signature.Length >= SignaturePng.Length
            && signature.AsSpan(0, SignaturePng.Length).SequenceEqual(SignaturePng))
        {
            return ".png";
        }

        if (signature.Length >= 3
            && signature[0] == 0xFF
            && signature[1] == 0xD8
            && signature[2] == 0xFF)
        {
            return ".jpg";
        }

        if (signature.Length >= 12
            && signature.AsSpan(0, 4).SequenceEqual("RIFF"u8)
            && signature.AsSpan(8, 4).SequenceEqual("WEBP"u8))
        {
            return ".webp";
        }

        return null;
    }
}
