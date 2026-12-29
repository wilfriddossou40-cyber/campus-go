using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record ParticipantSortieResponse(
    int ReservationId,
    string CodeReservation,
    DateTime DateReservation,
    string Nom,
    string Prenom,
    string Matricule,
    string Email,
    string Filiere,
    string Niveau,
    StatutReservation Statut,
    StatutPresence? Presence)
{
    public static ParticipantSortieResponse Depuis(Reservation reservation) => new(
        reservation.Id,
        reservation.CodeReservation,
        reservation.DateReservation,
        reservation.Etudiant.Nom,
        reservation.Etudiant.Prenom,
        reservation.Etudiant.Matricule,
        reservation.Etudiant.Email,
        reservation.Etudiant.Filiere,
        reservation.Etudiant.Niveau,
        reservation.Statut,
        reservation.Presence);
}
