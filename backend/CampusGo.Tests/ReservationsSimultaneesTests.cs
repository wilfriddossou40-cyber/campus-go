using System.Net;
using System.Net.Http.Json;
using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

// Le test est ignoré tant que la variable CAMPUSGO_TEST_PG n'est pas définie.
public sealed class FactPostgresAttribute : FactAttribute
{
    public FactPostgresAttribute()
    {
        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("CAMPUSGO_TEST_PG")))
            Skip = "Définir CAMPUSGO_TEST_PG pour lancer ce test.";
    }
}

public sealed class PostgresApiFactory : WebApplicationFactory<Program>
{
    // Base temporaire, différente à chaque lancement.
    private readonly string _connexion =
        $"{Environment.GetEnvironmentVariable("CAMPUSGO_TEST_PG")};Database=campusgo_test_{Guid.NewGuid():N}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureServices(services =>
        {
            services.RemoveDbContext<CampusGoDbContext>();
            services.AddDbContext<CampusGoDbContext>(options => options.UseNpgsql(_connexion));
        });
    }
}

public sealed class ReservationsSimultaneesTests
{
    private const string MotDePasse = "MotDePasse123!";

    [FactPostgres]
    public async Task UneSeulePlace_CinqDemandesSimultanees_UnSeulObtientLaPlace()
    {
        await using var factory = new PostgresApiFactory();
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();

        try
        {
            await db.Database.MigrateAsync();

            Utilisateur Creer(RoleUtilisateur role, string nom)
            {
                var utilisateur = new Utilisateur
                {
                    Nom = nom,
                    Prenom = "Test",
                    Matricule = nom,
                    Email = $"{nom}@example.com",
                    Filiere = "Informatique",
                    Niveau = "L3",
                    Role = role,
                    DateCreation = DateTime.UtcNow
                };
                utilisateur.MotDePasseHash = hasher.HashPassword(utilisateur, MotDePasse);
                db.Utilisateurs.Add(utilisateur);
                return utilisateur;
            }

            var organisateur = Creer(RoleUtilisateur.Organisateur, "organisateur");
            var etudiants = Enumerable.Range(1, 5)
                .Select(i => Creer(RoleUtilisateur.Etudiant, $"etudiant{i}"))
                .ToList();

            var sortie = new Sortie
            {
                Titre = "Sortie à une place",
                Description = "Test",
                TypeSortie = "Test",
                Lieu = "Campus",
                DateSortie = DateTime.SpecifyKind(DateTime.UtcNow.Date.AddDays(10), DateTimeKind.Utc),
                HeureDebut = new TimeOnly(9, 0),
                DateLimiteReservation = DateTime.UtcNow.AddDays(5),
                NombrePlaces = 1,
                PublicConcerne = "Étudiants",
                Prix = 0m,
                Statut = StatutSortie.Publiee,
                Organisateur = organisateur,
                DateCreation = DateTime.UtcNow
            };
            db.Sorties.Add(sortie);
            await db.SaveChangesAsync();

            var clients = new List<HttpClient>();
            foreach (var etudiant in etudiants)
            {
                var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
                var connexion = await client.PostAsJsonAsync(
                    "/api/auth/connexion", new { identifiant = etudiant.Email, motDePasse = MotDePasse });
                Assert.Equal(HttpStatusCode.OK, connexion.StatusCode);
                clients.Add(client);
            }

            // Les cinq demandes partent en même temps.
            var reponses = await Task.WhenAll(clients.Select(client =>
                client.PostAsync($"/api/reservations/sorties/{sortie.Id}", null)));

            Assert.All(reponses, reponse => Assert.Equal(HttpStatusCode.OK, reponse.StatusCode));

            var reservations = await db.Reservations.AsNoTracking().ToListAsync();
            Assert.Equal(5, reservations.Count);
            Assert.Single(reservations, r => r.Statut == StatutReservation.Confirmee);
            Assert.Equal(
                new int?[] { 1, 2, 3, 4 },
                reservations.Where(r => r.Statut == StatutReservation.EnAttente)
                    .Select(r => r.RangListeAttente)
                    .OrderBy(rang => rang));
        }
        finally
        {
            await db.Database.EnsureDeletedAsync();
        }
    }
}
