using CampusGo.API.Models;
using Microsoft.EntityFrameworkCore;

namespace CampusGo.API.Data;

public class CampusGoDbContext(DbContextOptions<CampusGoDbContext> options) : DbContext(options)
{
    public DbSet<Utilisateur> Utilisateurs => Set<Utilisateur>();
    public DbSet<Sortie> Sorties => Set<Sortie>();
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<Paiement> Paiements => Set<Paiement>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Utilisateur>(entity =>
        {
            entity.HasKey(utilisateur => utilisateur.Id);
            entity.Property(utilisateur => utilisateur.Nom).IsRequired().HasMaxLength(100);
            entity.Property(utilisateur => utilisateur.Prenom).IsRequired().HasMaxLength(100);
            entity.Property(utilisateur => utilisateur.Matricule).IsRequired().HasMaxLength(50);
            entity.Property(utilisateur => utilisateur.Email).IsRequired().HasMaxLength(150);
            entity.Property(utilisateur => utilisateur.Filiere).IsRequired().HasMaxLength(100);
            entity.Property(utilisateur => utilisateur.Niveau).IsRequired().HasMaxLength(50);
            entity.Property(utilisateur => utilisateur.MotDePasseHash).IsRequired();
            entity.Property(utilisateur => utilisateur.Role).IsRequired();
            entity.Property(utilisateur => utilisateur.DateCreation).IsRequired();
            entity.Property(utilisateur => utilisateur.VersionSession).IsRequired();
            entity.HasIndex(utilisateur => utilisateur.Email).IsUnique();
            entity.HasIndex(utilisateur => utilisateur.Matricule).IsUnique();
        });

        modelBuilder.Entity<Sortie>(entity =>
        {
            entity.HasKey(sortie => sortie.Id);
            entity.Property(sortie => sortie.Titre).IsRequired().HasMaxLength(150);
            entity.Property(sortie => sortie.Description).IsRequired();
            entity.Property(sortie => sortie.TypeSortie).IsRequired().HasMaxLength(100);
            entity.Property(sortie => sortie.Lieu).IsRequired().HasMaxLength(200);
            entity.Property(sortie => sortie.DateSortie).IsRequired();
            entity.Property(sortie => sortie.HeureDebut).IsRequired();
            entity.Property(sortie => sortie.HeureFin);
            entity.Property(sortie => sortie.DateLimiteReservation).IsRequired();
            entity.Property(sortie => sortie.NombrePlaces).IsRequired();
            entity.Property(sortie => sortie.PublicConcerne).IsRequired().HasMaxLength(150);
            entity.Property(sortie => sortie.Prix).IsRequired().HasPrecision(10, 2);
            entity.Property(sortie => sortie.Statut).IsRequired();
            entity.Property(sortie => sortie.OrganisateurId).IsRequired();
            entity.Property(sortie => sortie.DateCreation).IsRequired();
            entity.Property(sortie => sortie.DateModification);
            entity.HasOne(sortie => sortie.Organisateur)
                .WithMany()
                .HasForeignKey(sortie => sortie.OrganisateurId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Reservation>(entity =>
        {
            entity.HasKey(reservation => reservation.Id);
            entity.Property(reservation => reservation.DateReservation).IsRequired();
            entity.Property(reservation => reservation.Statut).IsRequired();
            entity.Property(reservation => reservation.EtudiantId).IsRequired();
            entity.Property(reservation => reservation.SortieId).IsRequired();
            entity.HasIndex(reservation => new { reservation.EtudiantId, reservation.SortieId }).IsUnique();
            entity.HasOne(reservation => reservation.Etudiant)
                .WithMany()
                .HasForeignKey(reservation => reservation.EtudiantId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(reservation => reservation.Sortie)
                .WithMany(sortie => sortie.Reservations)
                .HasForeignKey(reservation => reservation.SortieId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Paiement>(entity =>
        {
            entity.HasKey(paiement => paiement.Id);
            entity.Property(paiement => paiement.ReservationId).IsRequired();
            entity.Property(paiement => paiement.Montant).IsRequired().HasPrecision(10, 2);
            entity.Property(paiement => paiement.Statut).IsRequired();
            entity.Property(paiement => paiement.Fournisseur)
                .IsRequired()
                .HasMaxLength(50)
                .HasDefaultValue("FedaPay");
            entity.Property(paiement => paiement.ReferenceTransaction).HasMaxLength(150);
            entity.Property(paiement => paiement.IdentifiantTransaction).HasMaxLength(150);
            entity.Property(paiement => paiement.DateCreation).IsRequired();
            entity.HasIndex(paiement => paiement.ReservationId).IsUnique();
            entity.HasOne(paiement => paiement.Reservation)
                .WithOne(reservation => reservation.Paiement)
                .HasForeignKey<Paiement>(paiement => paiement.ReservationId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
