namespace CampusGo.API.Models;

public class Notification
{
    public int Id { get; set; }
    public TypeNotification Type { get; set; }
    public int DestinataireId { get; set; }
    public Utilisateur Destinataire { get; set; } = null!;
    public string Contenu { get; set; } = null!;
    public DateTime DateCreation { get; set; }
    public EtatNotification EtatEnvoi { get; set; }
    public DateTime? DateEnvoi { get; set; }
}

public enum TypeNotification
{
    ReservationCreee,
    PaiementConfirme,
    PaiementEchoue,
    SortieModifiee,
    SortieAnnulee,
    RappelAvantDepart
}

public enum EtatNotification
{
    EnAttente,
    Envoyee,
    Echec
}
