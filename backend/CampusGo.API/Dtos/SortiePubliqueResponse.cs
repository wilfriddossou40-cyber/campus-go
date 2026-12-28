using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record SortiePubliqueResponse(
    int Id,
    string Titre,
    string Description,
    string TypeSortie,
    string Lieu,
    DateTime DateSortie,
    TimeOnly HeureDebut,
    TimeOnly? HeureFin,
    string PublicConcerne,
    decimal Prix,
    DateTime DateLimiteReservation,
    int NombrePlaces,
    int ReservationsConfirmees,
    StatutSortie Statut,
    string OrganisateurNom,
    string OrganisateurPrenom,
    string? ImageCouverture)
{
    // Une sortie marquée Complete n'a plus de place, même si le comptage des réservations est inférieur à la capacité.
    public int PlacesDisponibles => Statut == StatutSortie.Complete
        ? 0
        : Math.Max(0, NombrePlaces - ReservationsConfirmees);
}
