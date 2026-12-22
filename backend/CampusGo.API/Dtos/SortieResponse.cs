using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record SortieResponse(
    int Id,
    string Titre,
    string Description,
    string Lieu,
    string? Type,
    string? PublicConcerne,
    DateTime DateSortie,
    DateTime? DateRetour,
    DateTime DateLimiteReservation,
    int NombrePlaces,
    decimal Prix,
    StatutSortie Statut,
    int OrganisateurId)
{
    public static SortieResponse Depuis(Sortie sortie) => new(
        sortie.Id,
        sortie.Titre,
        sortie.Description,
        sortie.Lieu,
        sortie.Type,
        sortie.PublicConcerne,
        sortie.DateSortie,
        sortie.DateRetour,
        sortie.DateLimiteReservation,
        sortie.NombrePlaces,
        sortie.Prix,
        sortie.Statut,
        sortie.OrganisateurId);
}
