using System.Security.Claims;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/reservations")]
[Authorize(Roles = nameof(RoleUtilisateur.Etudiant))]
public sealed class ReservationsController(CampusGoDbContext db) : ControllerBase
{
    [HttpPost("sorties/{sortieId:int}")]
    public async Task<IActionResult> Reserver(int sortieId)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();

        var sortie = await Verrouiller(sortieId);
        if (sortie is null) return NotFound();

        var maintenant = DateTime.UtcNow;
        if (sortie.Statut is not (StatutSortie.Publiee or StatutSortie.Complete)
            || Sortie.EnUtc(sortie.DateLimiteReservation) <= maintenant)
            return Conflit("Les réservations ne sont pas ouvertes pour cette sortie.");

        var etudiantId = IdUtilisateurConnecte;
        var reservation = await db.Reservations.SingleOrDefaultAsync(r =>
            r.SortieId == sortieId && r.EtudiantId == etudiantId);

        if (reservation is not null && reservation.Statut != StatutReservation.Annulee)
            return Conflit("Vous avez déjà une réservation pour cette sortie.");

        var attente = db.Reservations.Where(r =>
            r.SortieId == sortieId && r.Statut == StatutReservation.EnAttente);
        var placeLibre = await PlacesOccupees(sortieId) < sortie.NombrePlaces
            && !await attente.AnyAsync();
        int? rang = placeLibre ? null : (await attente.MaxAsync(r => r.RangListeAttente) ?? 0) + 1;

        if (reservation is null)
        {
            reservation = new Reservation
            {
                EtudiantId = etudiantId,
                SortieId = sortieId,
                CodeReservation = Guid.NewGuid().ToString("N")
            };
            db.Reservations.Add(reservation);
        }

        reservation.DateReservation = maintenant;
        reservation.Presence = null;
        reservation.RangListeAttente = rang;
        reservation.Statut = placeLibre ? StatutAvecPlace(sortie) : StatutReservation.EnAttente;

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new ReservationResponse(reservation.Id, reservation.CodeReservation,
            reservation.DateReservation, reservation.Statut, reservation.RangListeAttente,
            sortie.Id, sortie.Titre, sortie.DateSortie));
    }

    [HttpGet("mes-reservations")]
    public async Task<IActionResult> MesReservations()
    {
        var etudiantId = IdUtilisateurConnecte;
        var reservations = await db.Reservations
            .AsNoTracking()
            .Where(r => r.EtudiantId == etudiantId)
            .OrderByDescending(r => r.DateReservation)
            .Select(r => new ReservationResponse(r.Id, r.CodeReservation, r.DateReservation,
                r.Statut, r.RangListeAttente, r.SortieId, r.Sortie.Titre, r.Sortie.DateSortie))
            .ToListAsync();

        return Ok(reservations);
    }

    [HttpPost("{id:int}/annuler")]
    public async Task<IActionResult> Annuler(int id)
    {
        var etudiantId = IdUtilisateurConnecte;
        await using var transaction = await db.Database.BeginTransactionAsync();

        var sortieId = await db.Reservations
            .Where(r => r.Id == id && r.EtudiantId == etudiantId)
            .Select(r => (int?)r.SortieId)
            .SingleOrDefaultAsync();
        if (sortieId is null) return NotFound();

        var sortie = await Verrouiller(sortieId.Value);
        var reservation = await db.Reservations.SingleAsync(r => r.Id == id);

        if (reservation.Statut == StatutReservation.Annulee)
            return Conflit("Cette réservation est déjà annulée.");
        if (sortie!.DebutUtc <= DateTime.UtcNow)
            return Conflit("La sortie a déjà commencé.");

        reservation.Statut = StatutReservation.Annulee;
        reservation.RangListeAttente = null;
        await db.SaveChangesAsync();

        // La place libérée revient au premier de la liste d'attente.
        if (await PlacesOccupees(sortie.Id) < sortie.NombrePlaces)
        {
            var suivant = await db.Reservations
                .Where(r => r.SortieId == sortie.Id && r.Statut == StatutReservation.EnAttente)
                .OrderBy(r => r.RangListeAttente)
                .FirstOrDefaultAsync();

            if (suivant is not null)
            {
                suivant.Statut = StatutAvecPlace(sortie);
                suivant.RangListeAttente = null;
                await db.SaveChangesAsync();
            }
        }

        await transaction.CommitAsync();
        return NoContent();
    }

    // FOR UPDATE : les autres demandes pour cette sortie attendent la fin de la transaction.
    private async Task<Sortie?> Verrouiller(int sortieId) =>
        (await db.Sorties
            .FromSql($"""SELECT * FROM "Sorties" WHERE "Id" = {sortieId} FOR UPDATE""")
            .ToListAsync())
        .SingleOrDefault();

    private Task<int> PlacesOccupees(int sortieId) =>
        db.Reservations.CountAsync(r => r.SortieId == sortieId
            && (r.Statut == StatutReservation.Confirmee
                || r.Statut == StatutReservation.EnAttentePaiement));

    private static StatutReservation StatutAvecPlace(Sortie sortie) =>
        sortie.Prix > 0 ? StatutReservation.EnAttentePaiement : StatutReservation.Confirmee;

    private ConflictObjectResult Conflit(string detail) =>
        Conflict(new ProblemDetails { Status = 409, Title = "Action impossible", Detail = detail });

    private int IdUtilisateurConnecte =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
