using System.Security.Claims;
using Microsoft.AspNetCore.Hosting;
using CampusGo.API.Configuration;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using CampusGo.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/paiements")]
[Authorize(Roles = nameof(RoleUtilisateur.Etudiant))]
public sealed class PaiementsController(
    CampusGoDbContext db,
    FedaPayService fedaPay,
    TicketService ticketService,
    IOptions<FedaPayOptions> options,
    IWebHostEnvironment environment) : ControllerBase
{
    [HttpGet("miennes")]
    [ProducesResponseType(typeof(IEnumerable<PaiementHistoriqueResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> MesPaiements(CancellationToken cancellationToken)
    {
        var paiements = await db.Paiements
            .AsNoTracking()
            .Where(paiement => paiement.Reservation.EtudiantId == IdEtudiantConnecte)
            .OrderByDescending(paiement => paiement.DateCreation)
            .ThenByDescending(paiement => paiement.Id)
            .Select(paiement => new PaiementHistoriqueResponse(
                paiement.Id,
                paiement.ReservationId,
                paiement.Reservation.CodeReservation,
                paiement.Reservation.SortieId,
                paiement.Reservation.Sortie.Titre,
                paiement.Reservation.Sortie.DateSortie,
                paiement.Montant,
                paiement.Statut,
                paiement.Fournisseur,
                paiement.ReferenceTransaction,
                paiement.DateCreation,
                paiement.DateConfirmation))
            .ToListAsync(cancellationToken);

        return Ok(paiements);
    }

    [HttpPost("reservations/{reservationId:int}/checkout")]
    [ProducesResponseType(typeof(PaiementCheckoutResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status502BadGateway)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> CreerCheckout(
        int reservationId,
        CancellationToken cancellationToken)
    {
        var reservation = await db.Reservations
            .Include(item => item.Etudiant)
            .Include(item => item.Sortie)
            .Include(item => item.Paiement)
            .SingleOrDefaultAsync(item => item.Id == reservationId && item.EtudiantId == IdEtudiantConnecte, cancellationToken);
        if (reservation is null) return NotFound();
        if (reservation.Statut != StatutReservation.EnAttentePaiement || reservation.Sortie.Prix <= 0)
            return Conflit("Paiement indisponible", "Cette réservation ne nécessite pas de paiement ou n’est plus en attente.");
        if (reservation.Sortie.Statut != StatutSortie.Publiee)
            return Conflit("Paiement indisponible", "Cette sortie n’accepte plus de paiements.");

        var frontendBaseUrl = options.Value.FrontendBaseUrl?.TrimEnd('/') ?? string.Empty;
        if (!Uri.TryCreate(frontendBaseUrl, UriKind.Absolute, out var frontendUri)
            || (environment.IsDevelopment()
                ? frontendUri.Scheme is not ("http" or "https")
                : frontendUri.Scheme != Uri.UriSchemeHttps || frontendUri.IsLoopback))
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new ProblemDetails
            {
                Status = StatusCodes.Status503ServiceUnavailable,
                Title = "Adresse de retour du paiement indisponible",
                Detail = "Configurez FedaPay:FrontendBaseUrl avec l’adresse publique du site."
            });
        }

        var paiement = reservation.Paiement ?? new Paiement
        {
            Reservation = reservation,
            Montant = reservation.Sortie.Prix,
            Statut = StatutPaiement.EnAttente,
            DateCreation = DateTime.UtcNow
        };
        if (reservation.Paiement is null)
        {
            db.Paiements.Add(paiement);
            await db.SaveChangesAsync(cancellationToken);
        }
        try
        {
            if (paiement.Statut == StatutPaiement.Reussi)
            {
                if (reservation.Statut == StatutReservation.Confirmee)
                {
                    await ticketService.CreerTicketAsync(reservation.Id, cancellationToken);
                    await db.SaveChangesAsync(cancellationToken);
                }
                return Ok(new PaiementCheckoutResponse(paiement.Id, UrlRetour(paiement.Id, frontendBaseUrl)));
            }

            if (string.IsNullOrWhiteSpace(paiement.IdentifiantTransaction))
            {
                var callback = UrlRetour(paiement.Id, frontendBaseUrl);
                var identifiant = await fedaPay.CreerTransactionAsync(
                    paiement, reservation, callback, cancellationToken);
                paiement.IdentifiantTransaction = identifiant;
                paiement.ReferenceTransaction = reservation.CodeReservation;
                paiement.Statut = StatutPaiement.EnAttente;
                await db.SaveChangesAsync(cancellationToken);
            }
            else
            {
                var statutExterne = (await fedaPay.LireStatutTransactionAsync(
                    paiement.IdentifiantTransaction, paiement.Montant, cancellationToken)).ToLowerInvariant();
                if (statutExterne is "approved" or "transferred")
                {
                    paiement.Statut = StatutPaiement.Reussi;
                    paiement.DateConfirmation ??= DateTime.UtcNow;
                    reservation.Statut = StatutReservation.Confirmee;
                    await db.SaveChangesAsync(cancellationToken);
                    await ActualiserStatutSortieAsync(reservation.Sortie, cancellationToken);
                    await ticketService.CreerTicketAsync(reservation.Id, cancellationToken);
                    await db.SaveChangesAsync(cancellationToken);
                    return Ok(new PaiementCheckoutResponse(paiement.Id, UrlRetour(paiement.Id, frontendBaseUrl)));
                }
            }

            var url = await fedaPay.GenererUrlPaiementAsync(paiement.IdentifiantTransaction!, cancellationToken);
            return Ok(new PaiementCheckoutResponse(paiement.Id, url));
        }
        catch (InvalidOperationException exception)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new ProblemDetails
            {
                Status = StatusCodes.Status503ServiceUnavailable,
                Title = "Paiement FedaPay indisponible",
                Detail = exception.Message
            });
        }
        catch (HttpRequestException exception)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new ProblemDetails
            {
                Status = StatusCodes.Status502BadGateway,
                Title = "FedaPay n’a pas pu créer le paiement",
                Detail = exception.Message
            });
        }
    }

    [HttpGet("{paiementId:int}/verifier")]
    [ProducesResponseType(typeof(PaiementVerifieResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status502BadGateway)]
    public async Task<IActionResult> Verifier(int paiementId, CancellationToken cancellationToken)
    {
        var paiement = await db.Paiements
            .Include(item => item.Reservation)
                .ThenInclude(reservation => reservation.Sortie)
            .SingleOrDefaultAsync(item => item.Id == paiementId
                && item.Reservation.EtudiantId == IdEtudiantConnecte, cancellationToken);
        if (paiement is null) return NotFound();
        if (string.IsNullOrWhiteSpace(paiement.IdentifiantTransaction))
            return Conflit("Transaction introuvable", "Aucun paiement FedaPay n’a été démarré pour cette réservation.");

        try
        {
            var statut = (await fedaPay.LireStatutTransactionAsync(
                paiement.IdentifiantTransaction, paiement.Montant, cancellationToken))
                .ToLowerInvariant();
            if (statut is "approved" or "transferred")
            {
                paiement.Statut = StatutPaiement.Reussi;
                paiement.DateConfirmation ??= DateTime.UtcNow;
                if (paiement.Reservation.Statut == StatutReservation.EnAttentePaiement)
                    paiement.Reservation.Statut = StatutReservation.Confirmee;
            }
            else if (statut is "declined" or "failed")
            {
                paiement.Statut = StatutPaiement.Echoue;
                paiement.Reservation.Statut = StatutReservation.Annulee;
            }
            else if (statut is "canceled" or "cancelled")
            {
                paiement.Statut = StatutPaiement.Annule;
                paiement.Reservation.Statut = StatutReservation.Annulee;
            }

            await db.SaveChangesAsync(cancellationToken);
            await ActualiserStatutSortieAsync(paiement.Reservation.Sortie, cancellationToken);
            if (paiement.Statut == StatutPaiement.Reussi
                && paiement.Reservation.Statut == StatutReservation.Confirmee)
            {
                await ticketService.CreerTicketAsync(paiement.Reservation.Id, cancellationToken);
            }
            await db.SaveChangesAsync(cancellationToken);
            return Ok(new PaiementVerifieResponse(
                paiement.Id,
                paiement.Montant,
                paiement.Statut,
                paiement.Reservation.Statut));
        }
        catch (InvalidOperationException exception)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new ProblemDetails
            {
                Status = StatusCodes.Status503ServiceUnavailable,
                Title = "Paiement FedaPay indisponible",
                Detail = exception.Message
            });
        }
        catch (HttpRequestException exception)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new ProblemDetails
            {
                Status = StatusCodes.Status502BadGateway,
                Title = "Vérification FedaPay impossible",
                Detail = exception.Message
            });
        }
    }

    private int IdEtudiantConnecte => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static string UrlRetour(int paiementId, string frontendBaseUrl) =>
        $"{frontendBaseUrl}/paiement/retour?paiementId={paiementId}";

    private async Task ActualiserStatutSortieAsync(Sortie sortie, CancellationToken cancellationToken)
    {
        if (sortie.Statut is not (StatutSortie.Publiee or StatutSortie.Complete)) return;

        var reservationsConfirmees = await db.Reservations.CountAsync(
            item => item.SortieId == sortie.Id && item.Statut == StatutReservation.Confirmee,
            cancellationToken);
        sortie.Statut = reservationsConfirmees >= sortie.NombrePlaces
            ? StatutSortie.Complete
            : StatutSortie.Publiee;
    }

    private ConflictObjectResult Conflit(string titre, string detail) => Conflict(new ProblemDetails
    {
        Status = StatusCodes.Status409Conflict,
        Title = titre,
        Detail = detail
    });
}
