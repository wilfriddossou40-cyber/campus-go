using System.Linq.Expressions;
using System.Security.Claims;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/sorties")]
[Authorize(Roles = nameof(RoleUtilisateur.Organisateur))]
public sealed class SortiesController(CampusGoDbContext db, IWebHostEnvironment environment) : ControllerBase
{
    // Projection unique partagée par la liste et le détail : une seule requête, sans chargement des entités.
    private static readonly Expression<Func<Sortie, SortiePubliqueResponse>> ProjectionPublique =
        sortie => new SortiePubliqueResponse(
            sortie.Id,
            sortie.Titre,
            sortie.Description,
            sortie.ImageUrl,
            sortie.TypeSortie,
            sortie.Lieu,
            sortie.DateSortie,
            sortie.HeureDebut,
            sortie.HeureFin,
            sortie.PublicConcerne,
            sortie.Prix,
            sortie.DateLimiteReservation,
            sortie.NombrePlaces,
            sortie.Reservations.Count(reservation => reservation.Statut == StatutReservation.Confirmee),
            sortie.Statut,
            sortie.Organisateur.Nom,
            sortie.Organisateur.Prenom);

    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType(typeof(IEnumerable<SortiePubliqueResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListePublique()
    {
        var sorties = await db.Sorties
            .AsNoTracking()
            .Where(sortie => sortie.Statut == StatutSortie.Publiee || sortie.Statut == StatutSortie.Complete)
            .OrderBy(sortie => sortie.DateSortie)
            .ThenBy(sortie => sortie.HeureDebut)
            .ThenBy(sortie => sortie.Id)
            .Select(ProjectionPublique)
            .ToListAsync();

        return Ok(sorties);
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(SortiePubliqueResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DetailPublic(int id)
    {
        var sortie = await db.Sorties
            .AsNoTracking()
            .Where(sortie => sortie.Id == id
                && (sortie.Statut == StatutSortie.Publiee || sortie.Statut == StatutSortie.Complete))
            .Select(ProjectionPublique)
            .SingleOrDefaultAsync();

        return sortie is null ? NotFound() : Ok(sortie);
    }

    [HttpPost]
    [ProducesResponseType(typeof(SortieResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Creer(SortieRequest request)
    {
        // L'organisateur et le statut initial viennent toujours du serveur, jamais du client.
        var sortie = new Sortie
        {
            Statut = StatutSortie.Brouillon,
            OrganisateurId = IdUtilisateurConnecte,
            DateCreation = DateTime.UtcNow
        };
        Appliquer(request, sortie);

        db.Sorties.Add(sortie);
        await db.SaveChangesAsync();

        return Created($"/api/sorties/{sortie.Id}", SortieResponse.Depuis(sortie));
    }

    [HttpGet("mes-sorties")]
    [ProducesResponseType(typeof(IEnumerable<SortieResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> MesSorties()
    {
        var organisateurId = IdUtilisateurConnecte;
        var sorties = await db.Sorties
            .Where(sortie => sortie.OrganisateurId == organisateurId)
            .OrderBy(sortie => sortie.DateSortie)
            .AsNoTracking()
            .ToListAsync();

        return Ok(sorties.Select(SortieResponse.Depuis));
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(SortieResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Modifier(int id, SortieRequest request)
    {
        var sortie = await db.Sorties.FindAsync(id);
        if (sortie is null)
        {
            return NotFound();
        }

        if (sortie.OrganisateurId != IdUtilisateurConnecte)
        {
            return Forbid();
        }

        if (sortie.Statut is not (StatutSortie.Brouillon or StatutSortie.Publiee))
        {
            return Conflit(
                "Modification impossible",
                "Seules les sorties au statut Brouillon ou Publiee peuvent être modifiées.");
        }

        var reservationsActives = await db.Reservations.CountAsync(reservation =>
            reservation.SortieId == id
            && (reservation.Statut == StatutReservation.Confirmee
                || reservation.Statut == StatutReservation.EnAttentePaiement));
        if (request.NombrePlaces < reservationsActives)
        {
            return Conflit(
                "Capacité insuffisante",
                $"La capacité ne peut pas être inférieure aux {reservationsActives} réservations confirmées ou en attente de paiement.");
        }

        // Une date de retour conservée doit rester postérieure au nouveau départ.
        if (request.DateRetour is null && sortie.DateRetour <= request.DateSortie)
        {
            ModelState.AddModelError(
                nameof(request.DateRetour),
                "La date de retour doit être postérieure à la date de départ.");
            return ValidationProblem(ModelState);
        }

        Appliquer(request, sortie);
        sortie.DateModification = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return Ok(SortieResponse.Depuis(sortie));
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Supprimer(int id)
    {
        var sortie = await db.Sorties.FindAsync(id);
        if (sortie is null)
        {
            return NotFound();
        }

        if (sortie.OrganisateurId != IdUtilisateurConnecte)
        {
            return Forbid();
        }

        if (sortie.Statut is not (StatutSortie.Brouillon or StatutSortie.Annulee))
        {
            return Conflit(
                "Suppression impossible",
                "Seules les sorties en brouillon ou annul\u00e9es peuvent \u00eatre supprim\u00e9es.");
        }

        var reservations = await db.Reservations
            .Include(reservation => reservation.Paiement)
            .Where(reservation => reservation.SortieId == id)
            .ToListAsync();
        if (sortie.Statut == StatutSortie.Brouillon && reservations.Count > 0)
        {
            return Conflit(
                "Suppression impossible",
                "Un brouillon associé à des réservations ne peut pas être supprimé.");
        }

        db.Paiements.RemoveRange(reservations
            .Where(reservation => reservation.Paiement is not null)
            .Select(reservation => reservation.Paiement!));
        db.Reservations.RemoveRange(reservations);
        db.Sorties.Remove(sortie);
        await db.SaveChangesAsync();
        SupprimerAncienneImage(sortie.ImageUrl, RepertoireImages());

        return NoContent();
    }

    [HttpPost("{id:int}/publier")]
    [ProducesResponseType(typeof(SortieResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Publier(int id)
    {
        var sortie = await db.Sorties.FindAsync(id);
        if (sortie is null)
        {
            return NotFound();
        }

        if (sortie.OrganisateurId != IdUtilisateurConnecte)
        {
            return Forbid();
        }

        if (sortie.Statut != StatutSortie.Brouillon)
        {
            return Conflit(
                "Publication impossible",
                "Seule une sortie au statut Brouillon peut être publiée.");
        }

        var maintenant = DateTime.UtcNow;
        var dateLimite = Sortie.EnUtc(sortie.DateLimiteReservation);
        if (sortie.DebutUtc <= maintenant)
        {
            return Conflit(
                "Publication impossible",
                "La date et l'heure de début de la sortie sont déjà passées.");
        }

        if (dateLimite <= maintenant)
        {
            return Conflit(
                "Publication impossible",
                "La date limite de réservation est déjà passée.");
        }

        if (dateLimite >= sortie.DebutUtc)
        {
            return Conflit(
                "Publication impossible",
                "La date limite de réservation doit être antérieure au début de la sortie.");
        }

        sortie.Statut = StatutSortie.Publiee;
        sortie.DateModification = maintenant;
        await db.SaveChangesAsync();

        return Ok(SortieResponse.Depuis(sortie));
    }

    [HttpPut("{id:int}/image")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 6 * 1024 * 1024)]
    public async Task<IActionResult> ModifierImage(int id, [FromForm] IFormFile? image)
    {
        var sortie = await db.Sorties.FindAsync(id);
        if (sortie is null) return NotFound();
        if (sortie.OrganisateurId != IdUtilisateurConnecte) return Forbid();
        if (sortie.Statut is not (StatutSortie.Brouillon or StatutSortie.Publiee))
            return Conflit("Modification impossible", "L'image ne peut être modifiée que sur un brouillon ou une sortie publiée.");
        if (image is null || image.Length == 0)
            return BadRequest(new ProblemDetails { Title = "Choisissez une image à envoyer." });
        if (image.Length > 5 * 1024 * 1024)
            return BadRequest(new ProblemDetails { Title = "L'image ne doit pas dépasser 5 Mo." });

        var extension = image.ContentType.ToLowerInvariant() switch
        {
            "image/jpeg" => ".jpg",
            "image/png" => ".png",
            "image/webp" => ".webp",
            _ => null
        };
        if (extension is null || !await ContenuImageValide(image, extension))
            return BadRequest(new ProblemDetails { Title = "Formats acceptés : JPG, PNG ou WebP." });

        var repertoire = RepertoireImages();
        Directory.CreateDirectory(repertoire);
        var nomFichier = $"{Guid.NewGuid():N}{extension}";
        await using (var destination = System.IO.File.Create(Path.Combine(repertoire, nomFichier)))
            await image.CopyToAsync(destination);

        SupprimerAncienneImage(sortie.ImageUrl, repertoire);
        sortie.ImageUrl = $"/uploads/sorties/{nomFichier}";
        sortie.DateModification = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(SortieResponse.Depuis(sortie));
    }

    [HttpDelete("{id:int}/image")]
    public async Task<IActionResult> SupprimerImage(int id)
    {
        var sortie = await db.Sorties.FindAsync(id);
        if (sortie is null) return NotFound();
        if (sortie.OrganisateurId != IdUtilisateurConnecte) return Forbid();
        if (sortie.Statut is not (StatutSortie.Brouillon or StatutSortie.Publiee))
            return Conflit("Modification impossible", "L'image ne peut être modifiée que sur un brouillon ou une sortie publiée.");

        SupprimerAncienneImage(sortie.ImageUrl, RepertoireImages());
        sortie.ImageUrl = null;
        sortie.DateModification = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(SortieResponse.Depuis(sortie));
    }

    private string RepertoireImages() => Path.Combine(
        string.IsNullOrWhiteSpace(environment.WebRootPath)
            ? Path.Combine(environment.ContentRootPath, "wwwroot")
            : environment.WebRootPath,
        "uploads", "sorties");

    private static async Task<bool> ContenuImageValide(IFormFile image, string extension)
    {
        var signature = new byte[12];
        await using var stream = image.OpenReadStream();
        var lus = await stream.ReadAsync(signature);
        return extension switch
        {
            ".jpg" => lus >= 3 && signature[0] == 0xff && signature[1] == 0xd8 && signature[2] == 0xff,
            ".png" => lus >= 8 && signature.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
            ".webp" => lus >= 12 && signature.AsSpan(0, 4).SequenceEqual("RIFF"u8) && signature.AsSpan(8, 4).SequenceEqual("WEBP"u8),
            _ => false
        };
    }

    private static void SupprimerAncienneImage(string? imageUrl, string repertoire)
    {
        const string prefixe = "/uploads/sorties/";
        if (imageUrl is null || !imageUrl.StartsWith(prefixe, StringComparison.Ordinal)) return;
        var chemin = Path.Combine(repertoire, Path.GetFileName(imageUrl));
        if (System.IO.File.Exists(chemin)) System.IO.File.Delete(chemin);
    }

    [HttpPost("{id:int}/annuler")]
    [ProducesResponseType(typeof(SortieResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Annuler(int id)
    {
        var sortie = await db.Sorties.FindAsync(id);
        if (sortie is null)
        {
            return NotFound();
        }

        if (sortie.OrganisateurId != IdUtilisateurConnecte)
        {
            return Forbid();
        }

        if (sortie.Statut is not (StatutSortie.Brouillon or StatutSortie.Publiee or StatutSortie.Complete))
        {
            return Conflit(
                "Annulation impossible",
                "Seules les sorties au statut Brouillon, Publiee ou Complete peuvent être annulées.");
        }

        // L'annulation est logique : réservations et paiements liés restent inchangés.
        sortie.Statut = StatutSortie.Annulee;
        sortie.DateModification = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return Ok(SortieResponse.Depuis(sortie));
    }

    [HttpPost("{id:int}/terminer")]
    [ProducesResponseType(typeof(SortieResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Terminer(int id)
    {
        var sortie = await db.Sorties.FindAsync(id);
        if (sortie is null)
        {
            return NotFound();
        }

        if (sortie.OrganisateurId != IdUtilisateurConnecte)
        {
            return Forbid();
        }

        if (sortie.Statut is not (StatutSortie.Publiee or StatutSortie.Complete))
        {
            return Conflit(
                "Clôture impossible",
                "Seules les sorties au statut Publiee ou Complete peuvent être terminées.");
        }

        var maintenant = DateTime.UtcNow;
        if (sortie.FinUtc > maintenant)
        {
            return Conflit(
                "Clôture impossible",
                "La sortie n'est pas encore terminée.");
        }

        sortie.Statut = StatutSortie.Terminee;
        sortie.DateModification = maintenant;
        await db.SaveChangesAsync();

        return Ok(SortieResponse.Depuis(sortie));
    }

    private static void Appliquer(SortieRequest request, Sortie sortie)
    {
        sortie.Titre = request.Titre.Trim();
        sortie.Description = request.Description.Trim();
        sortie.TypeSortie = request.TypeSortie.Trim();
        sortie.Lieu = request.Lieu.Trim();
        sortie.Type = request.Type?.Trim() ?? sortie.Type;
        sortie.DateSortie = Sortie.NormaliserDateUtc(request.DateSortie!.Value);
        sortie.HeureDebut = request.HeureDebut!.Value;
        sortie.HeureFin = request.HeureFin;
        sortie.DateRetour = request.DateRetour ?? sortie.DateRetour;
        sortie.NombrePlaces = request.NombrePlaces;
        sortie.PublicConcerne = request.PublicConcerne.Trim();
        sortie.Prix = request.Prix;
        sortie.DateLimiteReservation = Sortie.EnUtc(request.DateLimiteReservation!.Value);
    }

    private ConflictObjectResult Conflit(string titre, string detail) =>
        Conflict(new ProblemDetails
        {
            Status = StatusCodes.Status409Conflict,
            Title = titre,
            Detail = detail
        });

    private int IdUtilisateurConnecte =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
