using System.Security.Claims;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/sorties/{sortieId:int}/participants")]
[Authorize(Roles = nameof(RoleUtilisateur.Organisateur))]
public sealed class ParticipantsController(CampusGoDbContext db) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ParticipantSortieResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Lister(
        int sortieId,
        [FromQuery] string? filiere,
        CancellationToken cancellationToken)
    {
        var organisateurId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var sortieExiste = await db.Sorties.AsNoTracking()
            .AnyAsync(sortie => sortie.Id == sortieId && sortie.OrganisateurId == organisateurId, cancellationToken);
        if (!sortieExiste) return NotFound();

        var query = db.Tickets.AsNoTracking()
            .Where(ticket => ticket.Reservation.SortieId == sortieId
                && ticket.Reservation.Statut == StatutReservation.Confirmee
                && (ticket.Reservation.Sortie.Prix == 0
                    || ticket.Reservation.Paiement!.Statut == StatutPaiement.Reussi));
        if (!string.IsNullOrWhiteSpace(filiere))
        {
            var filtre = filiere.Trim().ToLowerInvariant();
            query = query.Where(ticket => ticket.Filiere.ToLower() == filtre);
        }

        var participants = await query
            .OrderBy(ticket => ticket.Filiere.ToLower())
            .ThenBy(ticket => ticket.Niveau.ToLower())
            .ThenBy(ticket => ticket.Nom.ToLower())
            .ThenBy(ticket => ticket.Prenom.ToLower())
            .Select(ticket => new ParticipantSortieResponse(
                ticket.ReservationId,
                ticket.Matricule,
                ticket.Nom,
                ticket.Prenom,
                ticket.Filiere,
                ticket.Niveau))
            .ToListAsync(cancellationToken);

        return Ok(participants);
    }
}
