using System.Globalization;
using System.Security.Claims;
using System.Text;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using CampusGo.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/sorties/{sortieId:int}/tickets")]
[Authorize(Roles = nameof(RoleUtilisateur.Organisateur))]
public sealed class TicketsOrganisateurController(CampusGoDbContext db) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<TicketResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Lister(
        int sortieId,
        [FromQuery] string? filiere,
        CancellationToken cancellationToken)
    {
        var sortie = await SortiePossedee(sortieId, cancellationToken);
        if (sortie is null) return NotFound();

        var tickets = await TicketsDeLaSortie(sortieId, filiere, cancellationToken);
        return Ok(tickets.Select(TicketResponse.Depuis));
    }

    [HttpGet("pdf")]
    [Produces("application/pdf")]
    public async Task<IActionResult> TelechargerListe(
        int sortieId,
        [FromQuery] string? filiere,
        CancellationToken cancellationToken)
    {
        var sortie = await SortiePossedee(sortieId, cancellationToken);
        if (sortie is null) return NotFound();

        var tickets = await TicketsDeLaSortie(sortieId, filiere, cancellationToken);
        var suffixe = string.IsNullOrWhiteSpace(filiere) ? "" : $"-{Slug(filiere)}";
        return File(
            TicketPdfGenerator.GenererListeParticipants(sortie, tickets, filiere),
            "application/pdf",
            $"participants-sortie-{sortieId}{suffixe}.pdf");
    }

    private Task<Sortie?> SortiePossedee(int sortieId, CancellationToken cancellationToken) => db.Sorties
        .AsNoTracking()
        .SingleOrDefaultAsync(sortie => sortie.Id == sortieId
            && sortie.OrganisateurId == IdOrganisateurConnecte, cancellationToken);

    private Task<List<Ticket>> TicketsDeLaSortie(
        int sortieId,
        string? filiere,
        CancellationToken cancellationToken)
    {
        var query = db.Tickets
            .AsNoTracking()
            .Include(ticket => ticket.Reservation)
            .Where(ticket => ticket.Reservation.SortieId == sortieId
                && ticket.Reservation.Statut == StatutReservation.Confirmee
                && (ticket.Reservation.Sortie.Prix == 0
                    || ticket.Reservation.Paiement!.Statut == StatutPaiement.Reussi));

        if (!string.IsNullOrWhiteSpace(filiere))
        {
            var recherche = filiere.Trim().ToLowerInvariant();
            query = query.Where(ticket => ticket.Filiere.ToLower() == recherche);
        }

        return query
            .OrderBy(ticket => ticket.Filiere.ToLower())
            .ThenBy(ticket => ticket.Niveau.ToLower())
            .ThenBy(ticket => ticket.Nom.ToLower())
            .ThenBy(ticket => ticket.Prenom.ToLower())
            .ToListAsync(cancellationToken);
    }

    private int IdOrganisateurConnecte => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static string Slug(string value)
    {
        var sansAccents = value.Trim().Normalize(NormalizationForm.FormD);
        var caracteres = sansAccents
            .Where(character => CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
            .Select(character => char.IsLetterOrDigit(character) ? char.ToLowerInvariant(character) : '-');
        return string.Concat(caracteres).Trim('-');
    }
}
