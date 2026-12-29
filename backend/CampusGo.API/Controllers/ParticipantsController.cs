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
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Lister(int sortieId)
    {
        if (!await SortieAppartientAOrganisateur(sortieId)) return NotFound();

        var participants = await db.Reservations
            .AsNoTracking()
            .Where(reservation => reservation.SortieId == sortieId)
            .OrderBy(reservation => reservation.Etudiant.Nom)
            .ThenBy(reservation => reservation.Etudiant.Prenom)
            .Select(reservation => new ParticipantSortieResponse(
                reservation.Id,
                reservation.CodeReservation,
                reservation.DateReservation,
                reservation.Etudiant.Nom,
                reservation.Etudiant.Prenom,
                reservation.Etudiant.Matricule,
                reservation.Etudiant.Email,
                reservation.Etudiant.Filiere,
                reservation.Etudiant.Niveau,
                reservation.Statut,
                reservation.Presence))
            .ToListAsync();

        return Ok(participants);
    }

    [HttpPut("{reservationId:int}/presence")]
    [ProducesResponseType(typeof(ParticipantSortieResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> MarquerPresence(
        int sortieId,
        int reservationId,
        PresenceParticipantRequest request)
    {
        if (!await SortieAppartientAOrganisateur(sortieId)) return NotFound();

        var reservation = await db.Reservations
            .Include(item => item.Etudiant)
            .SingleOrDefaultAsync(item => item.Id == reservationId && item.SortieId == sortieId);
        if (reservation is null) return NotFound();
        if (reservation.Statut != StatutReservation.Confirmee)
        {
            return Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Présence indisponible",
                Detail = "Seules les réservations confirmées peuvent être pointées."
            });
        }

        reservation.Presence = request.Presence!.Value;
        await db.SaveChangesAsync();
        return Ok(ParticipantSortieResponse.Depuis(reservation));
    }

    private Task<bool> SortieAppartientAOrganisateur(int sortieId) => db.Sorties
        .AsNoTracking()
        .AnyAsync(sortie => sortie.Id == sortieId && sortie.OrganisateurId == IdOrganisateurConnecte);

    private int IdOrganisateurConnecte => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
