using System.Security.Claims;
using System.Data;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using CampusGo.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/reservations")]
[Authorize(Roles = nameof(RoleUtilisateur.Etudiant))]
public sealed class ReservationsController(CampusGoDbContext db, FedaPayService fedaPay) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType(typeof(ReservationResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ReservationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Reserver(ReservationRequest request)
    {
        var etudiantId = IdEtudiantConnecte;
        IDbContextTransaction? transaction = null;
        if (db.Database.IsRelational())
        {
            transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        }

        await using var transactionScope = transaction;
        var sortie = db.Database.IsRelational()
            ? await db.Sorties
                .FromSql($"SELECT * FROM \"Sorties\" WHERE \"Id\" = {request.SortieId} FOR UPDATE")
                .SingleOrDefaultAsync()
            : await db.Sorties.SingleOrDefaultAsync(s => s.Id == request.SortieId);
        if (sortie is null)
        {
            return NotFound();
        }

        var maintenant = DateTime.UtcNow;
        if (sortie.Statut != StatutSortie.Publiee
            || sortie.DebutUtc <= maintenant
            || Sortie.EnUtc(sortie.DateLimiteReservation) <= maintenant)
        {
            return Conflit("Réservation impossible", "Cette sortie n'accepte plus de réservations.");
        }
        var existante = await db.Reservations
            .Include(r => r.Sortie)
            .Include(r => r.Paiement)
            .SingleOrDefaultAsync(r => r.EtudiantId == etudiantId && r.SortieId == sortie.Id);
        if (existante?.Statut == StatutReservation.EnAttentePaiement && sortie.Prix > 0)
        {
            return Ok(ReservationResponse.Depuis(existante));
        }

        if (existante is { Statut: not StatutReservation.Annulee })
        {
            return Conflit("Réservation déjà existante", "Vous avez déjà une réservation pour cette sortie.");
        }

        var placesOccupees = await db.Reservations.CountAsync(r =>
            r.SortieId == sortie.Id
            && (r.Statut == StatutReservation.Confirmee
                || r.Statut == StatutReservation.EnAttentePaiement));
        if (placesOccupees >= sortie.NombrePlaces)
        {
            return Conflit("Sortie complète", "Il ne reste plus de place pour cette sortie.");
        }

        var reservation = existante ?? new Reservation { EtudiantId = etudiantId, SortieId = sortie.Id };
        reservation.CodeReservation = Guid.NewGuid().ToString("N").ToUpperInvariant();
        reservation.DateReservation = maintenant;
        reservation.Statut = sortie.Prix == 0
            ? StatutReservation.Confirmee
            : StatutReservation.EnAttentePaiement;
        reservation.RangListeAttente = null;
        reservation.Presence = null;

        if (sortie.Prix > 0)
        {
            if (reservation.Paiement is null)
            {
                reservation.Paiement = new Paiement
                {
                    Montant = sortie.Prix,
                    Statut = StatutPaiement.EnAttente,
                    DateCreation = maintenant
                };
            }
            else
            {
                reservation.Paiement.Montant = sortie.Prix;
                reservation.Paiement.Statut = StatutPaiement.EnAttente;
                reservation.Paiement.ReferenceTransaction = null;
                reservation.Paiement.IdentifiantTransaction = null;
                reservation.Paiement.DateCreation = maintenant;
                reservation.Paiement.DateConfirmation = null;
            }
        }

        if (existante is null)
        {
            db.Reservations.Add(reservation);
        }

        try
        {
            await db.SaveChangesAsync();
            if (transaction is not null)
            {
                await transaction.CommitAsync();
            }
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return Conflit("Réservation déjà existante", "Vous avez déjà une réservation pour cette sortie.");
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.SerializationFailure)
        {
            return Conflit("Sortie complète", "La disponibilité a changé pendant la réservation. Réessayez.");
        }

        return Created($"/api/reservations/{reservation.Id}", ReservationResponse.Depuis(reservation));
    }

    [HttpGet("miennes")]
    [ProducesResponseType(typeof(IEnumerable<ReservationResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> MesReservations()
    {
        var reservations = await db.Reservations
            .AsNoTracking()
            .Where(r => r.EtudiantId == IdEtudiantConnecte
                && r.Sortie.Statut != StatutSortie.Annulee)
            .Include(r => r.Sortie)
            .OrderByDescending(r => r.DateReservation)
            .ThenByDescending(r => r.Id)
            .ToListAsync();

        return Ok(reservations.Select(ReservationResponse.Depuis));
    }

    [HttpPost("{id:int}/annuler")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Annuler(int id)
    {
        var reservation = await db.Reservations
            .Include(r => r.Sortie)
            .Include(r => r.Paiement)
            .SingleOrDefaultAsync(r => r.Id == id && r.EtudiantId == IdEtudiantConnecte);
        if (reservation is null)
        {
            return NotFound();
        }

        if (reservation.Statut == StatutReservation.Annulee)
        {
            return NoContent();
        }

        if (reservation.Statut == StatutReservation.Confirmee
            && (reservation.Paiement is { Statut: StatutPaiement.Reussi }
                || reservation.Sortie.Statut != StatutSortie.Publiee
                || Sortie.EnUtc(reservation.Sortie.DateLimiteReservation) <= DateTime.UtcNow))
        {
            return Conflit(
                "Annulation indisponible",
                "Cette réservation payée ou clôturée ne peut pas être annulée via ce parcours.");
        }

        if (reservation.Statut == StatutReservation.EnAttentePaiement
            && !string.IsNullOrWhiteSpace(reservation.Paiement?.IdentifiantTransaction))
        {
            try
            {
                var statut = (await fedaPay.LireStatutTransactionAsync(
                    reservation.Paiement.IdentifiantTransaction,
                    reservation.Paiement.Montant)).ToLowerInvariant();
                if (statut is "approved" or "transferred")
                {
                    reservation.Paiement.Statut = StatutPaiement.Reussi;
                    reservation.Paiement.DateConfirmation ??= DateTime.UtcNow;
                    reservation.Statut = StatutReservation.Confirmee;
                    await db.SaveChangesAsync();
                    await ActualiserStatutSortieAsync(reservation.Sortie);
                    await db.SaveChangesAsync();
                    return Conflit("Annulation indisponible", "Le paiement a été confirmé. La réservation ne peut plus être annulée ici.");
                }

                if (statut == "pending")
                {
                    await fedaPay.AnnulerTransactionAsync(reservation.Paiement.IdentifiantTransaction);
                }
                else if (statut is not ("canceled" or "cancelled" or "declined" or "failed"))
                {
                    return Conflit("Annulation indisponible", "FedaPay n’a pas encore confirmé que le paiement peut être annulé. Réessayez dans un instant.");
                }
            }
            catch (InvalidOperationException exception)
            {
                return StatusCode(StatusCodes.Status503ServiceUnavailable, new ProblemDetails
                {
                    Status = StatusCodes.Status503ServiceUnavailable,
                    Title = "Vérification FedaPay indisponible",
                    Detail = exception.Message
                });
            }
            catch (HttpRequestException exception)
            {
                return StatusCode(StatusCodes.Status502BadGateway, new ProblemDetails
                {
                    Status = StatusCodes.Status502BadGateway,
                    Title = "Annulation FedaPay impossible",
                    Detail = exception.Message
                });
            }
        }

        reservation.Statut = StatutReservation.Annulee;
        reservation.RangListeAttente = null;
        if (reservation.Paiement is { Statut: StatutPaiement.EnAttente })
        {
            reservation.Paiement.Statut = StatutPaiement.Annule;
        }
        await db.SaveChangesAsync();
        await ActualiserStatutSortieAsync(reservation.Sortie);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private async Task ActualiserStatutSortieAsync(Sortie sortie)
    {
        if (sortie.Statut is not (StatutSortie.Publiee or StatutSortie.Complete)) return;

        var reservationsConfirmees = await db.Reservations.CountAsync(reservation =>
            reservation.SortieId == sortie.Id
            && reservation.Statut == StatutReservation.Confirmee);
        sortie.Statut = reservationsConfirmees >= sortie.NombrePlaces
            ? StatutSortie.Complete
            : StatutSortie.Publiee;
    }

    private int IdEtudiantConnecte => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private ConflictObjectResult Conflit(string titre, string detail) => Conflict(new ProblemDetails
    {
        Status = StatusCodes.Status409Conflict,
        Title = titre,
        Detail = detail
    });
}
