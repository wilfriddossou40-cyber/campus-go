using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class SortieRequest : IValidatableObject
{
    [Required(ErrorMessage = "Le titre est obligatoire.")]
    [StringLength(150, ErrorMessage = "Le titre ne doit pas dépasser 150 caractères.")]
    public string Titre { get; init; } = string.Empty;

    [Required(ErrorMessage = "La description est obligatoire.")]
    public string Description { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le lieu est obligatoire.")]
    [StringLength(200, ErrorMessage = "Le lieu ne doit pas dépasser 200 caractères.")]
    public string Lieu { get; init; } = string.Empty;

    [StringLength(100, ErrorMessage = "Le type ne doit pas dépasser 100 caractères.")]
    public string? Type { get; init; }

    [StringLength(200, ErrorMessage = "Le public concerné ne doit pas dépasser 200 caractères.")]
    public string? PublicConcerne { get; init; }

    [Required(ErrorMessage = "La date de sortie est obligatoire.")]
    public DateTime? DateSortie { get; init; }

    public DateTime? DateRetour { get; init; }

    [Required(ErrorMessage = "La date limite de réservation est obligatoire.")]
    public DateTime? DateLimiteReservation { get; init; }

    [Range(1, 100000, ErrorMessage = "Le nombre de places doit être au moins 1.")]
    public int NombrePlaces { get; init; }

    [Range(0, 10000000, ErrorMessage = "Le prix ne peut pas être négatif.")]
    public decimal Prix { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (DateSortie.HasValue && DateRetour.HasValue && DateRetour <= DateSortie)
        {
            yield return new ValidationResult(
                "La date de retour doit être postérieure à la date de départ.",
                [nameof(DateRetour)]);
        }

        if (DateSortie.HasValue &&
            DateLimiteReservation.HasValue &&
            DateLimiteReservation > DateSortie)
        {
            yield return new ValidationResult(
                "La date limite de réservation doit être antérieure ou égale à la date de départ.",
                [nameof(DateLimiteReservation)]);
        }
    }
}
