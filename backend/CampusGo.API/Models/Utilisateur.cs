namespace CampusGo.API.Models;

public class Utilisateur
{
    public int Id { get; set; }
    public string Nom { get; set; } = null!;
    public string Prenom { get; set; } = null!;
    public string Matricule { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Filiere { get; set; } = null!;
    public string Niveau { get; set; } = null!;
    public string MotDePasseHash { get; set; } = null!;
    public RoleUtilisateur Role { get; set; }
    public DateTime DateCreation { get; set; }
    public int VersionSession { get; set; }
}

public enum RoleUtilisateur
{
    Etudiant = 0,
    Organisateur = 1
}
