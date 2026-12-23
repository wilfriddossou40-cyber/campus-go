using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed record UtilisateurConnecteResponse(
    int Id,
    string Nom,
    string Prenom,
    string Matricule,
    string Email,
    string Filiere,
    string Niveau,
    RoleUtilisateur Role)
{
    public static UtilisateurConnecteResponse Depuis(Utilisateur utilisateur) => new(
        utilisateur.Id,
        utilisateur.Nom,
        utilisateur.Prenom,
        utilisateur.Matricule,
        utilisateur.Email,
        utilisateur.Filiere,
        utilisateur.Niveau,
        utilisateur.Role);
}
