using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record ReservationResponse(
    int Id,
    string CodeReservation,
    DateTime DateReservation,
    StatutReservation Statut,
    int SortieId,
    string SortieTitre,
    string? SortieImageUrl,
    DateTime DateSortie,
    string Lieu,
    decimal Prix)
{
    public static ReservationResponse Depuis(Reservation reservation) => new(
        reservation.Id,
        reservation.CodeReservation,
        reservation.DateReservation,
        reservation.Statut,
        reservation.SortieId,
        reservation.Sortie.Titre,
        reservation.Sortie.ImageUrl,
        reservation.Sortie.DateSortie,
        reservation.Sortie.Lieu,
        reservation.Sortie.Prix);
}
