using System.ComponentModel.DataAnnotations;
using CampusGo.API.Models;

namespace CampusGo.API.Dtos;

public sealed class PresenceParticipantRequest
{
    [Required]
    public StatutPresence? Presence { get; init; }
}
