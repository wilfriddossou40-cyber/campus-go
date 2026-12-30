namespace CampusGo.API.Models;

public sealed class Ticket
{
    public int Id { get; set; }
    public int ReservationId { get; set; }
    public Reservation Reservation { get; set; } = null!;
    public string Numero { get; set; } = null!;
    public string Matricule { get; set; } = null!;
    public string Nom { get; set; } = null!;
    public string Prenom { get; set; } = null!;
    public string Filiere { get; set; } = null!;
    public string Niveau { get; set; } = null!;
    public string SortieTitre { get; set; } = null!;
    public DateTime DateSortie { get; set; }
    public TimeOnly HeureDepart { get; set; }
    public string LieuDepart { get; set; } = null!;
    public decimal MontantPaye { get; set; }
    public DateTime DateCreation { get; set; }
}
