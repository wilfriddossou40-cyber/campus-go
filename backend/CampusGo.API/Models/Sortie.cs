using System.ComponentModel.DataAnnotations.Schema;

namespace CampusGo.API.Models;

public class Sortie
{
    public int Id { get; set; }
    public string Titre { get; set; } = null!;
    public string Description { get; set; } = null!;
    public string TypeSortie { get; set; } = null!;
    public string Lieu { get; set; } = null!;
    public string? Type { get; set; }
    public DateTime DateSortie { get; set; }
    public TimeOnly HeureDebut { get; set; }
    public TimeOnly? HeureFin { get; set; }
    public DateTime? DateRetour { get; set; }
    public DateTime DateLimiteReservation { get; set; }
    public int NombrePlaces { get; set; }
    public string PublicConcerne { get; set; } = null!;
    public decimal Prix { get; set; }
    public StatutSortie Statut { get; set; }
    public int OrganisateurId { get; set; }
    public DateTime DateCreation { get; set; }
    public DateTime? DateModification { get; set; }
    public string? ImageCouverture { get; set; }
    public Utilisateur Organisateur { get; set; } = null!;
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();

    [NotMapped]
    public DateTime DebutUtc => CombinerEnUtc(DateSortie, HeureDebut);

    [NotMapped]
    public DateTime FinUtc => HeureFin is { } heureFin ? CombinerEnUtc(DateSortie, heureFin) : DebutUtc;

    public static DateTime NormaliserDateUtc(DateTime date) =>
        DateTime.SpecifyKind(EnUtc(date).Date, DateTimeKind.Utc);

    public static DateTime EnUtc(DateTime valeur) => valeur.Kind switch
    {
        DateTimeKind.Utc => valeur,
        DateTimeKind.Local => valeur.ToUniversalTime(),
        _ => DateTime.SpecifyKind(valeur, DateTimeKind.Utc)
    };

    public static DateTime CombinerEnUtc(DateTime date, TimeOnly heure) =>
        DateTime.SpecifyKind(EnUtc(date).Date + heure.ToTimeSpan(), DateTimeKind.Utc);
}

public enum StatutSortie
{
    Brouillon,
    Publiee,
    Annulee,
    Terminee,
    Complete
}
