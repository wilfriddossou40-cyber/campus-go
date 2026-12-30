using System.Security.Claims;
using CampusGo.API.Authentication;
using CampusGo.API.Data;
using CampusGo.API.Dtos;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CampusGo.API.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    CampusGoDbContext db,
    IPasswordHasher<Utilisateur> passwordHasher) : ControllerBase
{
    // Hash factice pour effectuer une vérification même si le compte n'existe pas,
    // et ne pas révéler l'existence d'un compte par le temps de réponse.
    private static readonly string HashFactice =
        new PasswordHasher<Utilisateur>().HashPassword(new Utilisateur(), "MotDePasseFactice123!");

    [AllowAnonymous]
    [HttpPost("connexion")]
    [ProducesResponseType(typeof(UtilisateurConnecteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Connexion(ConnexionRequest request)
    {
        var identifiant = request.Identifiant.Trim();

        // L'inscription stocke l'email en minuscules et le matricule en majuscules.
        var utilisateur = identifiant.Contains('@')
            ? await db.Utilisateurs.SingleOrDefaultAsync(u => u.Email == identifiant.ToLowerInvariant())
            : await db.Utilisateurs.SingleOrDefaultAsync(u => u.Matricule == identifiant.ToUpperInvariant());

        if (utilisateur is null)
        {
            passwordHasher.VerifyHashedPassword(new Utilisateur(), HashFactice, request.MotDePasse);
            return IdentifiantsInvalides();
        }

        var verification = passwordHasher.VerifyHashedPassword(utilisateur, utilisateur.MotDePasseHash, request.MotDePasse);
        if (verification == PasswordVerificationResult.Failed)
        {
            return IdentifiantsInvalides();
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            utilisateur.MotDePasseHash = passwordHasher.HashPassword(utilisateur, request.MotDePasse);
            await db.SaveChangesAsync();
        }

        await ConnecterAsync(utilisateur);

        return Ok(UtilisateurConnecteResponse.Depuis(utilisateur));
    }

    [Authorize]
    [HttpGet("moi")]
    [ProducesResponseType(typeof(UtilisateurConnecteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Moi()
    {
        var utilisateur = await db.Utilisateurs.FindAsync(IdUtilisateurConnecte);
        if (utilisateur is null)
        {
            return Unauthorized();
        }

        return Ok(UtilisateurConnecteResponse.Depuis(utilisateur));
    }

    [Authorize]
    [HttpPut("moi")]
    [ProducesResponseType(typeof(UtilisateurConnecteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ModifierProfil(ModificationProfilRequest request)
    {
        var utilisateur = await db.Utilisateurs.FindAsync(IdUtilisateurConnecte);
        if (utilisateur is null)
        {
            return Unauthorized();
        }
        var email = request.Email.Trim().ToLowerInvariant();

        if (email != utilisateur.Email
            && passwordHasher.VerifyHashedPassword(utilisateur, utilisateur.MotDePasseHash,
                request.MotDePasseActuel ?? "") == PasswordVerificationResult.Failed)
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Mot de passe incorrect",
                Detail = "Saisissez votre mot de passe actuel pour changer d'e-mail."
            });
        }

        if (await db.Utilisateurs.AnyAsync(u => u.Email == email && u.Id != utilisateur.Id))
        {
            return EmailDejaUtilise();
        }

        // Seul l'organisateur peut modifier son nom et son prénom.
        if (utilisateur.Role == RoleUtilisateur.Organisateur)
        {
            if (string.IsNullOrWhiteSpace(request.Nom) || string.IsNullOrWhiteSpace(request.Prenom))
            {
                ModelState.AddModelError(nameof(request.Nom), "Le nom et le prénom sont obligatoires.");
                return ValidationProblem(ModelState);
            }

            utilisateur.Nom = request.Nom.Trim();
            utilisateur.Prenom = request.Prenom.Trim();
        }

        utilisateur.Email = email;


        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Deux modifications simultanées peuvent viser le même email :
            // l'index unique PostgreSQL empêche alors le doublon.
            return EmailDejaUtilise();
        }

        return Ok(UtilisateurConnecteResponse.Depuis(utilisateur));
    }

    [Authorize]
    [HttpPost("changer-mot-de-passe")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ChangerMotDePasse(ChangementMotDePasseRequest request)
    {
        var utilisateur = await db.Utilisateurs.FindAsync(IdUtilisateurConnecte);
        if (utilisateur is null)
        {
            return Unauthorized();
        }

        var verification = passwordHasher.VerifyHashedPassword(
            utilisateur, utilisateur.MotDePasseHash, request.MotDePasseActuel);
        if (verification == PasswordVerificationResult.Failed)
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Mot de passe actuel incorrect",
                Detail = "Le mot de passe actuel est incorrect."
            });
        }

        utilisateur.MotDePasseHash = passwordHasher.HashPassword(utilisateur, request.NouveauMotDePasse);

        // Invalide tous les cookies émis avec l'ancienne version de session.
        utilisateur.VersionSession++;
        await db.SaveChangesAsync();

        // Réémet un cookie pour la session courante avec la nouvelle version.
        await ConnecterAsync(utilisateur);

        return NoContent();
    }

    [AllowAnonymous]
    [HttpPost("deconnexion")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Deconnexion()
    {
        if (int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id))
        {
            var utilisateur = await db.Utilisateurs.FindAsync(id);
            if (utilisateur is not null)
            {
                utilisateur.VersionSession++;
                await db.SaveChangesAsync();
            }
        }

        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }

    private async Task ConnecterAsync(Utilisateur utilisateur)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, utilisateur.Id.ToString()),
            new(ClaimTypes.Name, $"{utilisateur.Prenom} {utilisateur.Nom}"),
            new(ClaimTypes.Email, utilisateur.Email),
            new(ClaimTypes.Role, utilisateur.Role.ToString()),
            new(AuthentificationCampusGo.ClaimMatricule, utilisateur.Matricule),
            new(AuthentificationCampusGo.ClaimVersionSession, utilisateur.VersionSession.ToString())
        };
        var principal = new ClaimsPrincipal(
            new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme));

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            principal,
            new AuthenticationProperties { IsPersistent = false });
    }

    private int IdUtilisateurConnecte =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private UnauthorizedObjectResult IdentifiantsInvalides() =>
        Unauthorized(new ProblemDetails
        {
            Status = StatusCodes.Status401Unauthorized,
            Title = "Identifiants invalides",
            Detail = "L'identifiant ou le mot de passe est incorrect."
        });

    private ConflictObjectResult EmailDejaUtilise() =>
        Conflict(new ProblemDetails
        {
            Status = StatusCodes.Status409Conflict,
            Title = "Email déjà utilisé",
            Detail = "Un compte existe déjà avec cet email."
        });
}
