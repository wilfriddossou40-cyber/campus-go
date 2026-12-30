using System.Net.Mail;
using System.Text;
using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Tools;

public static class ProvisionnementOrganisateur
{
    public static async Task ExecuterAsync(IServiceProvider services)
    {
        if (Console.IsInputRedirected)
        {
            Console.Error.WriteLine("Exécutez cette commande dans un terminal interactif pour saisir le mot de passe sans l'afficher.");
            return;
        }

        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Utilisateur>>();

        var nom = LireObligatoire("Nom");
        var prenom = LireObligatoire("Prénom");
        var matricule = LireObligatoire("Matricule organisateur").ToUpperInvariant();
        var email = LireEmail();
        var filiere = LireObligatoire("Filière");
        var niveau = LireObligatoire("Niveau");

        if (await db.Utilisateurs.AnyAsync(u => u.Email == email || u.Matricule == matricule))
        {
            Console.Error.WriteLine("Un compte utilise déjà cet email ou ce matricule.");
            return;
        }

        var motDePasse = LireMotDePasseConfirme();
        var organisateur = new Utilisateur
        {
            Nom = nom,
            Prenom = prenom,
            Matricule = matricule,
            Email = email,
            Filiere = filiere,
            Niveau = niveau,
            Role = RoleUtilisateur.Organisateur,
            DateCreation = DateTime.UtcNow
        };
        organisateur.MotDePasseHash = hasher.HashPassword(organisateur, motDePasse);

        db.Utilisateurs.Add(organisateur);
        await db.SaveChangesAsync();
        Console.WriteLine($"Compte organisateur créé pour {organisateur.Email}.");
    }

    private static string LireObligatoire(string libelle)
    {
        while (true)
        {
            Console.Write($"{libelle} : ");
            var valeur = Console.ReadLine()?.Trim();
            if (!string.IsNullOrWhiteSpace(valeur)) return valeur;
            Console.WriteLine("Cette valeur est obligatoire.");
        }
    }

    private static string LireEmail()
    {
        while (true)
        {
            var email = LireObligatoire("Email").ToLowerInvariant();
            try
            {
                _ = new MailAddress(email);
                return email;
            }
            catch (FormatException)
            {
                Console.WriteLine("Saisissez une adresse email valide.");
            }
        }
    }

    private static string LireMotDePasseConfirme()
    {
        while (true)
        {
            Console.Write("Mot de passe (8 caractères minimum) : ");
            var motDePasse = LireSecret();
            Console.WriteLine();
            if (motDePasse.Length < 8 || motDePasse.Length > 128)
            {
                Console.WriteLine("Le mot de passe doit contenir entre 8 et 128 caractères.");
                continue;
            }

            Console.Write("Confirmer le mot de passe : ");
            var confirmation = LireSecret();
            Console.WriteLine();
            if (motDePasse == confirmation) return motDePasse;
            Console.WriteLine("Les mots de passe ne correspondent pas. Recommencez.");
        }
    }

    private static string LireSecret()
    {
        var secret = new StringBuilder();
        while (true)
        {
            var touche = Console.ReadKey(intercept: true);
            if (touche.Key == ConsoleKey.Enter) return secret.ToString();
            if (touche.Key == ConsoleKey.Backspace)
            {
                if (secret.Length > 0)
                {
                    secret.Length--;
                    Console.Write("\b \b");
                }
                continue;
            }
            if (!char.IsControl(touche.KeyChar))
            {
                secret.Append(touche.KeyChar);
                Console.Write('*');
            }
        }
    }
}
