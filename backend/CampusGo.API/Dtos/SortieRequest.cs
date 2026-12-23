using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class SortieRequest
{
    [Required(ErrorMessage = "Le titre est obligatoire.")]
    [StringLength(150, ErrorMessage = "Le titre ne doit pas dépasser 150 caractères.")]
    public string Titre { get; init; } = string.Empty;

    [Required(ErrorMessage = "La description est obligatoire.")]
    public string Description { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le lieu est obligatoire.")]
    [StringLength(200, ErrorMessage = "Le lieu ne doit pas dépasser 200 caractères.")]
    public string Lieu { get; init; } = string.Empty;

    [Required(ErrorMessage = "La date de sortie est obligatoire.")]
    public DateTime? DateSortie { get; init; }

    [Required(ErrorMessage = "La date limite de réservation est obligatoire.")]
    public DateTime? DateLimiteReservation { get; init; }

    [Range(1, 100000, ErrorMessage = "Le nombre de places doit être au moins 1.")]
    public int NombrePlaces { get; init; }

    [Range(0, 10000000, ErrorMessage = "Le prix ne peut pas être négatif.")]
    public decimal Prix { get; init; }
}
