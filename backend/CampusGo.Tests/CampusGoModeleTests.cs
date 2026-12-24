using CampusGo.API.Data;
using CampusGo.API.Data.Migrations;
using CampusGo.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations.Operations;

namespace CampusGo.Tests;

public sealed class CampusGoModeleTests
{
    private static CampusGoDbContext CreerContexte()
    {
        var options = new DbContextOptionsBuilder<CampusGoDbContext>()
            .UseNpgsql("Host=localhost;Database=campusgo_model_tests;Username=campusgo")
            .Options;
        return new CampusGoDbContext(options);
    }

    [Fact]
    public void Model_ConserveLesValeursNumeriquesDesStatutsExistants()
    {
        Assert.Equal(0, (int)StatutSortie.Brouillon);
        Assert.Equal(1, (int)StatutSortie.Publiee);
        Assert.Equal(2, (int)StatutSortie.Annulee);
        Assert.Equal(3, (int)StatutSortie.Terminee);
        Assert.Equal(4, (int)StatutSortie.Complete);

        Assert.Equal(0, (int)StatutReservation.EnAttente);
        Assert.Equal(1, (int)StatutReservation.Confirmee);
        Assert.Equal(2, (int)StatutReservation.Annulee);
        Assert.Equal(3, (int)StatutReservation.EnAttentePaiement);
    }

    [Fact]
    public void Model_ConfigureLesContraintesEtRelationsDeIssue22()
    {
        using var db = CreerContexte();
        var model = db.Model;

        var reservation = model.FindEntityType(typeof(Reservation))!;
        Assert.Contains(reservation.GetIndexes(), index =>
            index.IsUnique && index.Properties.Select(property => property.Name)
                .SequenceEqual([nameof(Reservation.CodeReservation)]));
        Assert.Contains(reservation.GetIndexes(), index =>
            index.IsUnique && index.Properties.Select(property => property.Name)
                .SequenceEqual([nameof(Reservation.EtudiantId), nameof(Reservation.SortieId)]));
        Assert.Contains(reservation.GetIndexes(), index =>
            !index.IsUnique && index.Properties.Select(property => property.Name)
                .SequenceEqual([nameof(Reservation.SortieId), nameof(Reservation.Statut)]));
        Assert.Contains(reservation.GetIndexes(), index =>
            index.IsUnique && index.Properties.Select(property => property.Name)
                .SequenceEqual([nameof(Reservation.SortieId), nameof(Reservation.RangListeAttente)]));

        var paiement = model.FindEntityType(typeof(Paiement))!;
        var montant = paiement.FindProperty(nameof(Paiement.Montant))!;
        Assert.Equal(10, montant.GetPrecision());
        Assert.Equal(2, montant.GetScale());
        Assert.Contains(paiement.GetIndexes(), index =>
            index.IsUnique && index.GetFilter() == "\"IdentifiantTransaction\" IS NOT NULL");

        var notification = model.FindEntityType(typeof(Notification))!;
        var destinataireFk = Assert.Single(notification.GetForeignKeys());
        Assert.Equal(typeof(Utilisateur), destinataireFk.PrincipalEntityType.ClrType);
        Assert.Equal(DeleteBehavior.Restrict, destinataireFk.DeleteBehavior);

        var sortie = db.GetService<IDesignTimeModel>().Model.FindEntityType(typeof(Sortie))!;
        var checks = sortie.GetCheckConstraints().Select(constraint => constraint.Name).ToArray();
        Assert.Contains("CK_Sorties_NombrePlaces", checks);
        Assert.Contains("CK_Sorties_Prix", checks);
        Assert.Contains("CK_Sorties_DateRetour", checks);
        Assert.Contains("CK_Sorties_DateLimiteReservation", checks);
    }

    [Fact]
    public void Issue22Migration_ReconcilieLesAnciennesColonnesSansInventerDeCodes()
    {
        var migration = new _20261222160000_Issue22DataModel();
        var operations = migration.UpOperations;

        Assert.DoesNotContain(operations, operation =>
            operation is DropColumnOperation or DropTableOperation or DropIndexOperation);
        var scripts = string.Join(
            Environment.NewLine,
            operations.OfType<SqlOperation>().Select(operation => operation.Sql));
        Assert.Contains("TypeSortie", scripts, StringComparison.Ordinal);
        Assert.Contains("CodeUnique", scripts, StringComparison.Ordinal);
        Assert.Contains("CodeReservation", scripts, StringComparison.Ordinal);
        Assert.Contains("IF NOT EXISTS", scripts, StringComparison.Ordinal);
        Assert.Contains("missing or overlong reservation codes", scripts, StringComparison.Ordinal);
        Assert.Contains("CK_Sorties_NombrePlaces", scripts, StringComparison.Ordinal);
        Assert.Contains("CK_Sorties_Prix", scripts, StringComparison.Ordinal);
        Assert.DoesNotContain("'MIG-' ||", scripts, StringComparison.Ordinal);
    }
}
