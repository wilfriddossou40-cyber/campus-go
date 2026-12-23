using System.Security.Claims;
using CampusGo.API.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Authentication;

public static class AuthentificationCampusGo
{
    public const string ClaimMatricule = "matricule";
    public const string ClaimVersionSession = "version_session";

    public static IServiceCollection AddAuthentificationCampusGo(this IServiceCollection services)
    {
        services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
            .AddCookie(options =>
            {
                options.Cookie.Name = "CampusGo.Auth";
                options.Cookie.HttpOnly = true;
                options.Cookie.SameSite = SameSiteMode.Lax;
                options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                options.ExpireTimeSpan = TimeSpan.FromHours(8);
                options.SlidingExpiration = true;

                // Vérifie à chaque requête que le cookie correspond toujours à la base :
                // version de session (invalidation réelle à la déconnexion) et rôle (source fiable).
                options.Events.OnValidatePrincipal = async contexte =>
                {
                    var idClaim = contexte.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                    var versionClaim = contexte.Principal?.FindFirstValue(ClaimVersionSession);
                    var roleClaim = contexte.Principal?.FindFirstValue(ClaimTypes.Role);

                    if (!int.TryParse(idClaim, out var id)
                        || !int.TryParse(versionClaim, out var version)
                        || roleClaim is null)
                    {
                        contexte.RejectPrincipal();
                        await contexte.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                        return;
                    }

                    var db = contexte.HttpContext.RequestServices.GetRequiredService<CampusGoDbContext>();
                    var utilisateur = await db.Utilisateurs
                        .Where(utilisateur => utilisateur.Id == id)
                        .Select(utilisateur => new { utilisateur.VersionSession, utilisateur.Role })
                        .SingleOrDefaultAsync();

                    if (utilisateur is null
                        || utilisateur.VersionSession != version
                        || utilisateur.Role.ToString() != roleClaim)
                    {
                        contexte.RejectPrincipal();
                        await contexte.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                    }
                };

                // Une API renvoie 401/403, pas une redirection HTML vers une page de connexion.
                options.Events.OnRedirectToLogin = contexte =>
                {
                    contexte.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    return Task.CompletedTask;
                };

                options.Events.OnRedirectToAccessDenied = contexte =>
                {
                    contexte.Response.StatusCode = StatusCodes.Status403Forbidden;
                    return Task.CompletedTask;
                };
            });

        services.AddAuthorization(options =>
        {
            // Sécurisé par défaut : toute route exige une authentification.
            // Seules les actions explicitement marquées [AllowAnonymous] restent publiques.
            options.FallbackPolicy = new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .Build();
        });
        return services;
    }
}
