using System.Security.Cryptography;
using CampusGo.API.Data;
using CampusGo.API.Models;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Services;

public sealed class TicketService(CampusGoDbContext db)
{
    public async Task<Ticket> CreerTicketAsync(int reservationId, CancellationToken cancellationToken = default)
    {
        var existant = await db.Tickets
            .Include(ticket => ticket.Reservation)
            .SingleOrDefaultAsync(ticket => ticket.ReservationId == reservationId, cancellationToken);
        if (existant is not null) return existant;

        var reservation = await db.Reservations
            .Include(item => item.Etudiant)
            .Include(item => item.Sortie)
            .Include(item => item.Paiement)
            .SingleOrDefaultAsync(item => item.Id == reservationId, cancellationToken)
            ?? throw new InvalidOperationException("La réservation liée au ticket est introuvable.");

        var sortieGratuite = reservation.Sortie.Prix == 0;
        var paiementConfirme = reservation.Paiement?.Statut == StatutPaiement.Reussi;
        if (reservation.Statut != StatutReservation.Confirmee || (!sortieGratuite && !paiementConfirme))
        {
            throw new InvalidOperationException("Un ticket est créé uniquement après confirmation du paiement.");
        }

        var ticket = new Ticket
        {
            ReservationId = reservation.Id,
            Numero = $"CG-{RandomNumberGenerator.GetHexString(12)}",
            Matricule = reservation.Etudiant.Matricule,
            Nom = reservation.Etudiant.Nom,
            Prenom = reservation.Etudiant.Prenom,
            Filiere = reservation.Etudiant.Filiere,
            Niveau = reservation.Etudiant.Niveau,
            SortieTitre = reservation.Sortie.Titre,
            DateSortie = reservation.Sortie.DateSortie,
            HeureDepart = reservation.Sortie.HeureDebut,
            LieuDepart = reservation.Sortie.Lieu,
            MontantPaye = sortieGratuite ? 0 : reservation.Paiement!.Montant,
            DateCreation = DateTime.UtcNow
        };

        db.Tickets.Add(ticket);
        return ticket;
    }
}
