using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Tools;

public static class ImportationSortiesAccueil
{
    private sealed record SortieAccueil(
        string Titre,
        string Description,
        string TypeSortie,
        string Lieu,
        string ImageSource,
        string ImageNom,
        DateTime DateSortie,
        TimeOnly HeureDebut,
        TimeOnly HeureFin,
        DateTime DateLimiteReservation,
        int NombrePlaces,
        decimal Prix);

    private static readonly SortieAccueil[] Sorties =
    [
        new(
            "Découverte du Port autonome de Cotonou",
            "Visite pédagogique des installations portuaires pour observer les infrastructures, comprendre la chaîne logistique et découvrir les métiers du transport maritime. Le programme comprend une présentation du port et un parcours encadré sur le site.",
            "Visite académique",
            "Port autonome de Cotonou, Bénin",
            "image_2.png",
            "accueil-port-cotonou.png",
            Date(2027, 1, 14),
            new TimeOnly(8, 0),
            new TimeOnly(15, 0),
            Date(2027, 1, 7),
            40,
            2500m),
        new(
            "Sur le terrain à Ouidah",
            "Journée d’étude à Ouidah pour relier les enseignements aux réalités du territoire. La sortie prévoit des observations de terrain, des échanges guidés et un temps de synthèse pédagogique.",
            "Voyage d’étude",
            "Ouidah, Bénin",
            "image_3.png",
            "accueil-ouidah.png",
            Date(2027, 2, 22),
            new TimeOnly(7, 0),
            new TimeOnly(17, 0),
            Date(2027, 2, 15),
            40,
            5000m),
        new(
            "Les enjeux de la cybersécurité au Bénin",
            "Conférence consacrée aux risques numériques, à la protection des systèmes d’information et aux métiers de la cybersécurité. Les étudiants pourront échanger avec les intervenants à l’issue des présentations.",
            "Conférence",
            "Campus ISGG, Bénin",
            "image_4.png",
            "accueil-cybersecurite.png",
            Date(2027, 3, 6),
            new TimeOnly(9, 0),
            new TimeOnly(13, 0),
            Date(2027, 2, 27),
            80,
            3000m)
    ];

    public static async Task ExecuterAsync(IServiceProvider services, IWebHostEnvironment environment)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CampusGoDbContext>();
        var organisateurs = await db.Utilisateurs
            .Where(utilisateur => utilisateur.Role == RoleUtilisateur.Organisateur)
            .OrderBy(utilisateur => utilisateur.Id)
            .ToListAsync();

        if (organisateurs.Count == 0)
        {
            Console.Error.WriteLine("Aucun compte organisateur n’existe. Créez d’abord le compte organisateur, puis relancez cette commande.");
            return;
        }

        var organisateur = organisateurs.Count == 1
            ? organisateurs[0]
            : ChoisirOrganisateur(organisateurs);
        if (organisateur is null) return;

        var racineProjet = Path.GetFullPath(Path.Combine(environment.ContentRootPath, "..", ".."));
        var dossierImagesSource = Path.Combine(racineProjet, "maquette", "public");
        var dossierImagesCible = Path.Combine(environment.WebRootPath, "uploads", "sorties");
        Directory.CreateDirectory(dossierImagesCible);

        var ajouts = 0;
        foreach (var definition in Sorties)
        {
            var existe = await db.Sorties.AnyAsync(sortie =>
                sortie.OrganisateurId == organisateur.Id && sortie.Titre == definition.Titre);
            if (existe)
            {
                Console.WriteLine($"Déjà présente, ignorée : {definition.Titre}");
                continue;
            }

            var source = Path.Combine(dossierImagesSource, definition.ImageSource);
            if (!File.Exists(source))
            {
                Console.Error.WriteLine($"Image introuvable : {source}");
                return;
            }

            var imageUrl = $"/uploads/sorties/{definition.ImageNom}";
            var cible = Path.Combine(dossierImagesCible, definition.ImageNom);
            if (!File.Exists(cible)) File.Copy(source, cible);

            db.Sorties.Add(new Sortie
            {
                Titre = definition.Titre,
                Description = definition.Description,
                TypeSortie = definition.TypeSortie,
                Lieu = definition.Lieu,
                ImageUrl = imageUrl,
                DateSortie = definition.DateSortie,
                HeureDebut = definition.HeureDebut,
                HeureFin = definition.HeureFin,
                DateLimiteReservation = definition.DateLimiteReservation,
                NombrePlaces = definition.NombrePlaces,
                PublicConcerne = "Étudiants de l’ISGG",
                Prix = definition.Prix,
                Statut = StatutSortie.Publiee,
                OrganisateurId = organisateur.Id,
                DateCreation = DateTime.UtcNow
            });
            ajouts++;
        }

        await db.SaveChangesAsync();
        Console.WriteLine($"Import terminé pour {organisateur.Prenom} {organisateur.Nom} ({organisateur.Email}) : {ajouts} sortie(s) ajoutée(s), {Sorties.Length - ajouts} déjà présente(s).");
    }

    private static Utilisateur? ChoisirOrganisateur(IReadOnlyList<Utilisateur> organisateurs)
    {
        Console.WriteLine("Plusieurs comptes organisateurs existent. Choisissez le propriétaire de ces sorties :");
        for (var index = 0; index < organisateurs.Count; index++)
        {
            var organisateur = organisateurs[index];
            Console.WriteLine($"{index + 1}. {organisateur.Prenom} {organisateur.Nom} — {organisateur.Email}");
        }

        Console.Write("Numéro : ");
        var choix = Console.ReadLine();
        if (!int.TryParse(choix, out var indexChoisi) || indexChoisi < 1 || indexChoisi > organisateurs.Count)
        {
            Console.Error.WriteLine("Choix invalide. Aucune sortie n’a été ajoutée.");
            return null;
        }

        return organisateurs[indexChoisi - 1];
    }

    private static DateTime Date(int annee, int mois, int jour) =>
        new(annee, mois, jour, 0, 0, 0, DateTimeKind.Utc);
}
