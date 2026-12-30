using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class ModificationProfilRequest
{
    [StringLength(100, ErrorMessage = "Le nom ne doit pas dépasser 100 caractères.")]
    public string? Nom { get; init; }

    [StringLength(100, ErrorMessage = "Le prénom ne doit pas dépasser 100 caractères.")]
    public string? Prenom { get; init; }

    [Required(ErrorMessage = "L'email est obligatoire.")]
    [EmailAddress(ErrorMessage = "L'email n'est pas valide.")]
    [StringLength(150, ErrorMessage = "L'email ne doit pas dépasser 150 caractères.")]
    public string Email { get; init; } = string.Empty;

    [StringLength(128)]
    public string? MotDePasseActuel { get; init; }
}