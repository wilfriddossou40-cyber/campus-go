namespace CampusGo.API.Dtos;

public sealed record ParticipantSortieResponse(
    int ReservationId,
    string Matricule,
    string Nom,
    string Prenom,
    string Filiere,
    string Niveau);
