using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record EtudiantInscritResponse(
    int Id,
    string Nom,
    string Prenom,
    string Matricule,
    string Email,
    string Filiere,
    string Niveau,
    RoleUtilisateur Role,
    DateTime DateCreation);
