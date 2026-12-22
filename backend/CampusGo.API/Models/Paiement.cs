namespace CampusGo.API.Models;

public class Paiement
{
    public int Id { get; set; }
    public int ReservationId { get; set; }
    public Reservation Reservation { get; set; } = null!;
    public decimal Montant { get; set; }
    public StatutPaiement Statut { get; set; }
    public string Fournisseur { get; set; } = "FedaPay";
    public string? ReferenceTransaction { get; set; }
    public string? IdentifiantTransaction { get; set; }
    public DateTime DateCreation { get; set; }
    public DateTime? DateConfirmation { get; set; }
}

public enum StatutPaiement
{
    EnAttente,
    Reussi,
    Echoue,
    Annule
}
