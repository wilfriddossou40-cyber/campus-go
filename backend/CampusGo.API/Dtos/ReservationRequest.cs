using System.ComponentModel.DataAnnotations;

namespace CampusGo.API.Dtos;

public sealed class ReservationRequest
{
    [Range(1, int.MaxValue)]
    public int SortieId { get; init; }
}
