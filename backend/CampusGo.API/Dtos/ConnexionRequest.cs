using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class ConnexionRequest
{
    [Required(ErrorMessage = "L'identifiant est obligatoire.")]
    [StringLength(150, ErrorMessage = "L'identifiant ne doit pas dépasser 150 caractères.")]
    public string Identifiant { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le mot de passe est obligatoire.")]
    [StringLength(128, ErrorMessage = "Le mot de passe ne doit pas dépasser 128 caractères.")]
    public string MotDePasse { get; init; } = string.Empty;
}
