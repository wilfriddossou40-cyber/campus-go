namespace CampusGo.API.Models;

public class Utilisateur
{
    public int Id { get; set; }
    public string Nom { get; set; } = null!;
    public string Prenom { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string MotDePasseHash { get; set; } = null!;
    public RoleUtilisateur Role { get; set; }
    public DateTime DateCreation { get; set; }
}

public enum RoleUtilisateur
{
    Etudiant,
    Organisateur
}
