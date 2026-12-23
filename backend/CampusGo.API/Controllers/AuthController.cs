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

        return Ok(UtilisateurConnecteResponse.Depuis(utilisateur));
    }

    [Authorize]
    [HttpGet("moi")]
    [ProducesResponseType(typeof(UtilisateurConnecteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Moi()
    {
        var id = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var utilisateur = await db.Utilisateurs.FindAsync(id);
        if (utilisateur is null)
        {
            return Unauthorized();
        }

        return Ok(UtilisateurConnecteResponse.Depuis(utilisateur));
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

    private UnauthorizedObjectResult IdentifiantsInvalides() =>
        Unauthorized(new ProblemDetails
        {
            Status = StatusCodes.Status401Unauthorized,
            Title = "Identifiants invalides",
            Detail = "L'identifiant ou le mot de passe est incorrect."
        });
}
