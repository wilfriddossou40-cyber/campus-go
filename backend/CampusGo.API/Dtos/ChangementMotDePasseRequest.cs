using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class ChangementMotDePasseRequest
{
    [Required(ErrorMessage = "Le mot de passe actuel est obligatoire.")]
    [StringLength(128, ErrorMessage = "Le mot de passe actuel ne doit pas dépasser 128 caractères.")]
    public string MotDePasseActuel { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le nouveau mot de passe est obligatoire.")]
    [StringLength(128, MinimumLength = 8, ErrorMessage = "Le nouveau mot de passe doit contenir entre 8 et 128 caractères.")]
    public string NouveauMotDePasse { get; init; } = string.Empty;

    [Required(ErrorMessage = "La confirmation du nouveau mot de passe est obligatoire.")]
    [StringLength(128, ErrorMessage = "La confirmation ne doit pas dépasser 128 caractères.")]
    [Compare(nameof(NouveauMotDePasse), ErrorMessage = "Le nouveau mot de passe et sa confirmation ne correspondent pas.")]
    public string ConfirmationMotDePasse { get; init; } = string.Empty;
}
