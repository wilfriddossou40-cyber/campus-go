using System.Security.Claims;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/statistiques")]
[Authorize(Roles = nameof(RoleUtilisateur.Organisateur))]
public sealed class StatistiquesController(CampusGoDbContext db) : ControllerBase
{
    [HttpGet("organisateur")]
    [ProducesResponseType(typeof(StatistiquesOrganisateurResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> PourOrganisateur(CancellationToken cancellationToken)
    {
        var organisateurId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var lignes = await db.Sorties
            .AsNoTracking()
            .Where(sortie => sortie.OrganisateurId == organisateurId)
            .OrderBy(sortie => sortie.DateSortie)
            .Select(sortie => new
            {
                sortie.Id,
                sortie.Titre,
                sortie.DateSortie,
                Statut = sortie.Statut.ToString(),
                sortie.NombrePlaces,
                ReservationsConfirmees = sortie.Reservations.Count(reservation => reservation.Statut == StatutReservation.Confirmee),
                ReservationsEnAttentePaiement = sortie.Reservations.Count(reservation => reservation.Statut == StatutReservation.EnAttentePaiement)
            })
            .ToListAsync(cancellationToken);

        var montantsParSortie = await db.Paiements
            .AsNoTracking()
            .Where(paiement => paiement.Statut == StatutPaiement.Reussi
                && paiement.Reservation.Sortie.OrganisateurId == organisateurId)
            .GroupBy(paiement => paiement.Reservation.SortieId)
            .Select(groupe => new { SortieId = groupe.Key, Montant = groupe.Sum(paiement => paiement.Montant) })
            .ToDictionaryAsync(item => item.SortieId, item => item.Montant, cancellationToken);

        var sorties = lignes.Select(sortie => new StatistiqueSortieOrganisateurResponse(
            sortie.Id,
            sortie.Titre,
            sortie.DateSortie,
            sortie.Statut,
            sortie.NombrePlaces,
            sortie.ReservationsConfirmees,
            sortie.ReservationsEnAttentePaiement,
            montantsParSortie.GetValueOrDefault(sortie.Id))).ToList();

        var reponse = new StatistiquesOrganisateurResponse(
            sorties.Count,
            sorties.Count(sortie => sortie.Statut == nameof(StatutSortie.Publiee)),
            sorties.Count(sortie => sortie.Statut == nameof(StatutSortie.Brouillon)),
            sorties.Count(sortie => sortie.Statut == nameof(StatutSortie.Annulee)),
            sorties.Sum(sortie => sortie.ReservationsConfirmees),
            sorties.Sum(sortie => sortie.ReservationsEnAttentePaiement),
            sorties.Sum(sortie => sortie.MontantEncaisse),
            sorties);

        return Ok(reponse);
    }
}
