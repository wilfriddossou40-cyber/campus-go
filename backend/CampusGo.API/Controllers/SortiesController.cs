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
public sealed class SortiesController(CampusGoDbContext db) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType(typeof(SortieResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Creer(SortieRequest request)
    {
        // L'organisateur est toujours l'utilisateur authentifié, jamais une valeur du client.
        var sortie = new Sortie
        {
            Titre = request.Titre.Trim(),
            Description = request.Description.Trim(),
            Lieu = request.Lieu.Trim(),
            DateSortie = request.DateSortie!.Value,
            DateLimiteReservation = request.DateLimiteReservation!.Value,
            NombrePlaces = request.NombrePlaces,
            Prix = request.Prix,
            Statut = StatutSortie.Brouillon,
            OrganisateurId = IdUtilisateurConnecte
        };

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

        sortie.Titre = request.Titre.Trim();
        sortie.Description = request.Description.Trim();
        sortie.Lieu = request.Lieu.Trim();
        sortie.DateSortie = request.DateSortie!.Value;
        sortie.DateLimiteReservation = request.DateLimiteReservation!.Value;
        sortie.NombrePlaces = request.NombrePlaces;
        sortie.Prix = request.Prix;

        await db.SaveChangesAsync();

        return Ok(SortieResponse.Depuis(sortie));
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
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

        db.Sorties.Remove(sortie);
        await db.SaveChangesAsync();

        return NoContent();
    }

    private int IdUtilisateurConnecte =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
