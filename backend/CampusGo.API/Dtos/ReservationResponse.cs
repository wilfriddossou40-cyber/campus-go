using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record ReservationResponse(
    int Id, string CodeReservation, DateTime DateReservation,
    StatutReservation Statut, int? RangListeAttente,
    int SortieId, string TitreSortie, DateTime DateSortie);
