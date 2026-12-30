using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record TicketResponse(
    int Id,
    string Numero,
    int ReservationId,
    int SortieId,
    string Matricule,
    string Nom,
    string Prenom,
    string Filiere,
    string Niveau,
    string SortieTitre,
    DateTime DateSortie,
    TimeOnly HeureDepart,
    string LieuDepart,
    decimal MontantPaye,
    DateTime DateCreation)
{
    public static TicketResponse Depuis(Ticket ticket) => new(
        ticket.Id,
        ticket.Numero,
        ticket.ReservationId,
        ticket.Reservation.SortieId,
        ticket.Matricule,
        ticket.Nom,
        ticket.Prenom,
        ticket.Filiere,
        ticket.Niveau,
        ticket.SortieTitre,
        ticket.DateSortie,
        ticket.HeureDepart,
        ticket.LieuDepart,
        ticket.MontantPaye,
        ticket.DateCreation);
}

