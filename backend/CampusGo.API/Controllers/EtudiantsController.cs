using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/etudiants")]
public sealed class EtudiantsController(
    CampusGoDbContext db,
    IPasswordHasher<Utilisateur> passwordHasher) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("inscription")]
    [ProducesResponseType(typeof(EtudiantInscritResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Inscrire(InscriptionEtudiantRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var matricule = request.Matricule.Trim().ToUpperInvariant();

        if (await db.Utilisateurs.AnyAsync(u => u.Email == email))
        {
            return Conflit("Email déjà utilisé", "Un compte existe déjà avec cet email.");
        }

        if (await db.Utilisateurs.AnyAsync(u => u.Matricule == matricule))
        {
            return Conflit("Matricule déjà utilisé", "Un compte existe déjà avec ce matricule.");
        }

        var etudiant = new Utilisateur
        {
            Nom = request.Nom.Trim(),
            Prenom = request.Prenom.Trim(),
            Matricule = matricule,
            Email = email,
            Filiere = request.Filiere.Trim(),
            Niveau = request.Niveau.Trim(),
            Role = RoleUtilisateur.Etudiant,
            DateCreation = DateTime.UtcNow
        };
        etudiant.MotDePasseHash = passwordHasher.HashPassword(etudiant, request.MotDePasse);

        db.Utilisateurs.Add(etudiant);

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Deux inscriptions simultanées peuvent passer les vérifications ci-dessus :
            // les index uniques PostgreSQL empêchent alors le doublon.
            return Conflit("Compte déjà existant", "Un compte existe déjà avec cet email ou ce matricule.");
        }

        var reponse = new EtudiantInscritResponse(
            etudiant.Id,
            etudiant.Nom,
            etudiant.Prenom,
            etudiant.Matricule,
            etudiant.Email,
            etudiant.Filiere,
            etudiant.Niveau,
            etudiant.Role,
            etudiant.DateCreation);

        return Created($"/api/etudiants/{etudiant.Id}", reponse);
    }

    private ConflictObjectResult Conflit(string titre, string detail) =>
        Conflict(new ProblemDetails
        {
            Status = StatusCodes.Status409Conflict,
            Title = titre,
            Detail = detail
        });
}
