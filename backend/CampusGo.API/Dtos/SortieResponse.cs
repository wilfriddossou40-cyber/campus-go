using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record SortieResponse(
    int Id,
    string Titre,
    string Description,
    string TypeSortie,
    string Lieu,
    DateTime DateSortie,
    TimeOnly HeureDebut,
    TimeOnly? HeureFin,
    int NombrePlaces,
    string PublicConcerne,
    decimal Prix,
    DateTime DateLimiteReservation,
    StatutSortie Statut,
    int OrganisateurId,
    DateTime DateCreation,
    DateTime? DateModification)
{
    public static SortieResponse Depuis(Sortie sortie) => new(
        sortie.Id,
        sortie.Titre,
        sortie.Description,
        sortie.TypeSortie,
        sortie.Lieu,
        sortie.DateSortie,
        sortie.HeureDebut,
        sortie.HeureFin,
        sortie.NombrePlaces,
        sortie.PublicConcerne,
        sortie.Prix,
        sortie.DateLimiteReservation,
        sortie.Statut,
        sortie.OrganisateurId,
        sortie.DateCreation,
        sortie.DateModification);
}
