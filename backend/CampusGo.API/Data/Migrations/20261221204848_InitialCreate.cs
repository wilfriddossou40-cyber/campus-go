using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CampusGo.API.Data.Migrations;

/// <inheritdoc />
public partial class _20261221204848_InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Utilisateurs",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                Nom = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Prenom = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Email = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                MotDePasseHash = table.Column<string>(type: "text", nullable: false),
                Role = table.Column<int>(type: "integer", nullable: false),
                DateCreation = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Utilisateurs", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Sorties",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                Titre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                Description = table.Column<string>(type: "text", nullable: false),
                Lieu = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                DateSortie = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                DateLimiteReservation = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                NombrePlaces = table.Column<int>(type: "integer", nullable: false),
                Prix = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                Statut = table.Column<int>(type: "integer", nullable: false),
                OrganisateurId = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Sorties", x => x.Id);
                table.ForeignKey(
                    name: "FK_Sorties_Utilisateurs_OrganisateurId",
                    column: x => x.OrganisateurId,
                    principalTable: "Utilisateurs",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Reservations",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                DateReservation = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                Statut = table.Column<int>(type: "integer", nullable: false),
                EtudiantId = table.Column<int>(type: "integer", nullable: false),
                SortieId = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Reservations", x => x.Id);
                table.ForeignKey(
                    name: "FK_Reservations_Sorties_SortieId",
                    column: x => x.SortieId,
                    principalTable: "Sorties",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Reservations_Utilisateurs_EtudiantId",
                    column: x => x.EtudiantId,
                    principalTable: "Utilisateurs",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Paiements",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                ReservationId = table.Column<int>(type: "integer", nullable: false),
                Montant = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                Statut = table.Column<int>(type: "integer", nullable: false),
                Fournisseur = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "FedaPay"),
                ReferenceTransaction = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                IdentifiantTransaction = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                DateCreation = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                DateConfirmation = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Paiements", x => x.Id);
                table.ForeignKey(
                    name: "FK_Paiements_Reservations_ReservationId",
                    column: x => x.ReservationId,
                    principalTable: "Reservations",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Paiements_ReservationId",
            table: "Paiements",
            column: "ReservationId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Reservations_EtudiantId_SortieId",
            table: "Reservations",
            columns: new[] { "EtudiantId", "SortieId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Reservations_SortieId",
            table: "Reservations",
            column: "SortieId");

        migrationBuilder.CreateIndex(
            name: "IX_Sorties_OrganisateurId",
            table: "Sorties",
            column: "OrganisateurId");

        migrationBuilder.CreateIndex(
            name: "IX_Utilisateurs_Email",
            table: "Utilisateurs",
            column: "Email",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Paiements");

        migrationBuilder.DropTable(
            name: "Reservations");

        migrationBuilder.DropTable(
            name: "Sorties");

        migrationBuilder.DropTable(
            name: "Utilisateurs");
    }
}
