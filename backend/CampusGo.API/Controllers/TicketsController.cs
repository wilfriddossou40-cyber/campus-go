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
[Route("api/tickets")]
[Authorize(Roles = nameof(RoleUtilisateur.Etudiant))]
public sealed class TicketsController(CampusGoDbContext db) : ControllerBase
{
    [HttpGet("miennes")]
    [ProducesResponseType(typeof(IEnumerable<TicketResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> MesTickets(CancellationToken cancellationToken)
    {
        var tickets = await db.Tickets
            .AsNoTracking()
            .Include(ticket => ticket.Reservation)
            .Where(ticket => ticket.Reservation.EtudiantId == IdEtudiantConnecte)
            .OrderByDescending(ticket => ticket.DateCreation)
            .ToListAsync(cancellationToken);

        return Ok(tickets.Select(TicketResponse.Depuis));
    }

    [HttpGet("{id:int}/pdf")]
    [Produces("application/pdf")]
    public async Task<IActionResult> Telecharger(int id, CancellationToken cancellationToken)
    {
        var ticket = await db.Tickets
            .AsNoTracking()
            .Include(item => item.Reservation)
            .SingleOrDefaultAsync(item => item.Id == id
                && item.Reservation.EtudiantId == IdEtudiantConnecte, cancellationToken);
        if (ticket is null) return NotFound();

        var nom = $"ticket-{ticket.Numero}.pdf";
        return File(TicketPdfGenerator.GenererTicket(ticket), "application/pdf", nom);
    }

    private int IdEtudiantConnecte => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
