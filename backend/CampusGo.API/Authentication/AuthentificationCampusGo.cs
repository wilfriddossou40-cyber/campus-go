using System.Security.Claims;
using CampusGo.API.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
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

                // Vérifie à chaque requête que le cookie correspond à la version de session en base.
                // Incrémenter VersionSession à la déconnexion invalide donc aussi les cookies copiés.
                options.Events.OnValidatePrincipal = async contexte =>
                {
                    var idClaim = contexte.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                    var versionClaim = contexte.Principal?.FindFirstValue(ClaimVersionSession);

                    if (!int.TryParse(idClaim, out var id) || !int.TryParse(versionClaim, out var version))
                    {
                        contexte.RejectPrincipal();
                        await contexte.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                        return;
                    }

                    var db = contexte.HttpContext.RequestServices.GetRequiredService<CampusGoDbContext>();
                    var versionActuelle = await db.Utilisateurs
                        .Where(utilisateur => utilisateur.Id == id)
                        .Select(utilisateur => (int?)utilisateur.VersionSession)
                        .SingleOrDefaultAsync();

                    if (versionActuelle != version)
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

        services.AddAuthorization();
        return services;
    }
}
