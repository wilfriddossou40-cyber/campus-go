namespace CampusGo.API.Models;

public class Reservation
{
    public int Id { get; set; }
    public DateTime DateReservation { get; set; }
    public StatutReservation Statut { get; set; }
    public int EtudiantId { get; set; }
    public Utilisateur Etudiant { get; set; } = null!;
    public int SortieId { get; set; }
    public Sortie Sortie { get; set; } = null!;
    public Paiement? Paiement { get; set; }
}

public enum StatutReservation
{
    EnAttente,
    Confirmee,
    Annulee
}
