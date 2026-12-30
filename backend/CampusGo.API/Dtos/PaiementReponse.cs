using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record PaiementCheckoutResponse(int PaiementId, string CheckoutUrl);

public sealed record PaiementHistoriqueResponse(
    int Id,
    int ReservationId,
    string CodeReservation,
    int SortieId,
    string SortieTitre,
    DateTime DateSortie,
    decimal Montant,
    StatutPaiement Statut,
    string Fournisseur,
    string? ReferenceTransaction,
    DateTime DateCreation,
    DateTime? DateConfirmation);

public sealed record PaiementVerifieResponse(
    int PaiementId,
    decimal Montant,
    StatutPaiement StatutPaiement,
    StatutReservation StatutReservation);
