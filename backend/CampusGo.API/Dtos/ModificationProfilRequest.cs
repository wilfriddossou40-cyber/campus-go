using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class ModificationProfilRequest
{
    [Required(ErrorMessage = "Le nom est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le nom ne doit pas dépasser 100 caractères.")]
    public string Nom { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le prénom est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le prénom ne doit pas dépasser 100 caractères.")]
    public string Prenom { get; init; } = string.Empty;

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
}
