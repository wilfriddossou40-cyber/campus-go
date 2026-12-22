namespace CampusGo.API.Models;

public class Sortie
{
    public int Id { get; set; }
    public string Titre { get; set; } = null!;
    public string Description { get; set; } = null!;
    public string Lieu { get; set; } = null!;
    public string? Type { get; set; }
    public string? PublicConcerne { get; set; }
    public DateTime DateSortie { get; set; }
    public DateTime? DateRetour { get; set; }
    public DateTime DateLimiteReservation { get; set; }
    public int NombrePlaces { get; set; }
    public decimal Prix { get; set; }
    public StatutSortie Statut { get; set; }
    public int OrganisateurId { get; set; }
    public Utilisateur Organisateur { get; set; } = null!;
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}

public enum StatutSortie
{
    Brouillon = 0,
    Publiee = 1,
    Annulee = 2,
    Terminee = 3,
    Complete = 4
}
