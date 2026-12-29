namespace CampusGo.API.Dtos;

public sealed record StatistiquesOrganisateurResponse(
    int TotalSorties,
    int SortiesPubliees,
    int SortiesBrouillon,
    int SortiesAnnulees,
    int TotalReservationsConfirmees,
    int ReservationsEnAttentePaiement,
    decimal MontantTotalEncaisse,
    IReadOnlyList<StatistiqueSortieOrganisateurResponse> Sorties);

public sealed record StatistiqueSortieOrganisateurResponse(
    int SortieId,
    string Titre,
    DateTime DateSortie,
    string Statut,
    int NombrePlaces,
    int ReservationsConfirmees,
    int ReservationsEnAttentePaiement,
    decimal MontantEncaisse);
