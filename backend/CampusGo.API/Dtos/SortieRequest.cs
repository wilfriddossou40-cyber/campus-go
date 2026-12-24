using System.ComponentModel.DataAnnotations;
using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed class SortieRequest : IValidatableObject
{
    [Required(ErrorMessage = "Le titre est obligatoire.")]
    [StringLength(150, ErrorMessage = "Le titre ne doit pas dépasser 150 caractères.")]
    public string Titre { get; init; } = string.Empty;

    [Required(ErrorMessage = "La description est obligatoire.")]
    public string Description { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le type de sortie est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le type de sortie ne doit pas dépasser 100 caractères.")]
    public string TypeSortie { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le lieu est obligatoire.")]
    [StringLength(200, ErrorMessage = "Le lieu ne doit pas dépasser 200 caractères.")]
    public string Lieu { get; init; } = string.Empty;

    [StringLength(100, ErrorMessage = "Le type ne doit pas dépasser 100 caractères.")]
    public string? Type { get; init; }

    [Required(ErrorMessage = "La date de sortie est obligatoire.")]
    public DateTime? DateSortie { get; init; }

    [Required(ErrorMessage = "L'heure de début est obligatoire.")]
    public TimeOnly? HeureDebut { get; init; }

    public TimeOnly? HeureFin { get; init; }
    public DateTime? DateRetour { get; init; }

    [Required(ErrorMessage = "La date limite de réservation est obligatoire.")]
    public DateTime? DateLimiteReservation { get; init; }

    [Range(1, 100000, ErrorMessage = "Le nombre de places doit être au moins 1.")]
    public int NombrePlaces { get; init; }

    [Required(ErrorMessage = "Le public concerné est obligatoire.")]
    [StringLength(150, ErrorMessage = "Le public concerné ne doit pas dépasser 150 caractères.")]
    public string PublicConcerne { get; init; } = string.Empty;

    [Range(0, 10000000, ErrorMessage = "Le prix ne peut pas être négatif.")]
    public decimal Prix { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (DateSortie is null || HeureDebut is null)
        {
            yield break;
        }

        var debutUtc = Sortie.CombinerEnUtc(DateSortie.Value, HeureDebut.Value);
        var maintenant = DateTime.UtcNow;

        if (debutUtc <= maintenant)
        {
            yield return new ValidationResult(
                "La date et l'heure de début doivent être dans le futur.",
                [nameof(DateSortie), nameof(HeureDebut)]);
        }

        if (DateLimiteReservation is { } dateLimite)
        {
            var limiteUtc = Sortie.EnUtc(dateLimite);
            if (limiteUtc <= maintenant)
            {
                yield return new ValidationResult(
                    "La date limite de réservation doit être dans le futur.",
                    [nameof(DateLimiteReservation)]);
            }

            if (limiteUtc >= debutUtc)
            {
                yield return new ValidationResult(
                    "La date limite de réservation doit être antérieure au début de la sortie.",
                    [nameof(DateLimiteReservation)]);
            }
        }

        if (HeureFin is { } heureFin && heureFin <= HeureDebut.Value)
        {
            yield return new ValidationResult(
                "L'heure de fin doit être postérieure à l'heure de début.",
                [nameof(HeureFin)]);
        }

        if (DateRetour.HasValue && DateRetour <= DateSortie)
        {
            yield return new ValidationResult(
                "La date de retour doit être postérieure à la date de départ.",
                [nameof(DateRetour)]);
        }
    }
}
