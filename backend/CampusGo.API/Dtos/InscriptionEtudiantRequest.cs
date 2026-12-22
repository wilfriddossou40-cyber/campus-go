using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class InscriptionEtudiantRequest
{
    [Required(ErrorMessage = "Le nom est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le nom ne doit pas dépasser 100 caractères.")]
    public string Nom { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le prénom est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le prénom ne doit pas dépasser 100 caractères.")]
    public string Prenom { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le matricule est obligatoire.")]
    [StringLength(50, ErrorMessage = "Le matricule ne doit pas dépasser 50 caractères.")]
    public string Matricule { get; init; } = string.Empty;

    [Required(ErrorMessage = "L'email est obligatoire.")]
    [EmailAddress(ErrorMessage = "L'email n'est pas valide.")]
    [StringLength(150, ErrorMessage = "L'email ne doit pas dépasser 150 caractères.")]
    public string Email { get; init; } = string.Empty;

    [Required(ErrorMessage = "La filière est obligatoire.")]
    [StringLength(100, ErrorMessage = "La filière ne doit pas dépasser 100 caractères.")]
    public string Filiere { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le niveau est obligatoire.")]
    [StringLength(50, ErrorMessage = "Le niveau ne doit pas dépasser 50 caractères.")]
    public string Niveau { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le mot de passe est obligatoire.")]
    [StringLength(128, MinimumLength = 8, ErrorMessage = "Le mot de passe doit contenir entre 8 et 128 caractères.")]
    public string MotDePasse { get; init; } = string.Empty;
}
