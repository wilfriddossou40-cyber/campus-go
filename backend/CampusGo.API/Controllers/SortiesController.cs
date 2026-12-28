using System.Linq.Expressions;
using System.Security.Claims;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using CampusGo.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/sorties")]
[Authorize(Roles = nameof(RoleUtilisateur.Organisateur))]
public sealed class SortiesController(
    CampusGoDbContext db,
    IStockageImagesSorties stockageImages) : ControllerBase
{
    // Projection unique partagée par la liste et le détail : une seule requête, sans chargement des entités.
    private static readonly Expression<Func<Sortie, SortiePubliqueResponse>> ProjectionPublique =
        sortie => new SortiePubliqueResponse(
            sortie.Id,
            sortie.Titre,
            sortie.Description,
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
            sortie.Organisateur.Prenom,
            sortie.ImageCouverture);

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

        var reservationsConfirmees = await db.Reservations.CountAsync(reservation =>
            reservation.SortieId == id && reservation.Statut == StatutReservation.Confirmee);
        if (request.NombrePlaces < reservationsConfirmees)
        {
            return Conflit(
                "Capacité insuffisante",
                $"La capacité ne peut pas être inférieure aux {reservationsConfirmees} réservations confirmées.");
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

    [HttpPut("{id:int}/image-couverture")]
    [ProducesResponseType(typeof(SortieResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ImporterImageCouverture(
        int id,
        IFormFile? fichier,
        CancellationToken cancellationToken)
    {
        var sortie = await db.Sorties.FindAsync([id], cancellationToken);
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
                "Import d’image impossible",
                "Seules les sorties au statut Brouillon ou Publiee peuvent avoir une image de couverture modifiée.");
        }

        var resultat = await stockageImages.EnregistrerAsync(fichier, cancellationToken);
        if (!resultat.Succes)
        {
            ModelState.AddModelError("fichier", resultat.Erreur!);
            return ValidationProblem(ModelState);
        }

        var ancienneImage = sortie.ImageCouverture;
        sortie.ImageCouverture = resultat.CheminPublic;
        sortie.DateModification = DateTime.UtcNow;
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            await stockageImages.SupprimerAsync(resultat.CheminPublic);
            throw;
        }

        if (!string.IsNullOrWhiteSpace(ancienneImage))
        {
            await stockageImages.SupprimerAsync(ancienneImage);
        }

        return Ok(SortieResponse.Depuis(sortie));
    }

    [HttpDelete("{id:int}/image-couverture")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SupprimerImageCouverture(int id)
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
                "Suppression d’image impossible",
                "Seules les sorties au statut Brouillon ou Publiee peuvent avoir une image de couverture modifiée.");
        }

        var ancienneImage = sortie.ImageCouverture;
        if (string.IsNullOrWhiteSpace(ancienneImage))
        {
            return NoContent();
        }

        sortie.ImageCouverture = null;
        sortie.DateModification = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await stockageImages.SupprimerAsync(ancienneImage);

        return NoContent();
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

        if (sortie.Statut != StatutSortie.Brouillon)
        {
            return Conflit(
                "Suppression impossible",
                "Seule une sortie au statut Brouillon peut être supprimée.");
        }

        if (await db.Reservations.AnyAsync(reservation => reservation.SortieId == id))
        {
            return Conflit(
                "Suppression impossible",
                "Une sortie avec des réservations ne peut pas être supprimée.");
        }

        var imageCouverture = sortie.ImageCouverture;
        db.Sorties.Remove(sortie);
        await db.SaveChangesAsync();
        await stockageImages.SupprimerAsync(imageCouverture);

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