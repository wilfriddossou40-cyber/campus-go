using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

/// <inheritdoc />
public partial class _20261222143754_AjoutChampsEtudiant : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Filiere",
            table: "Utilisateurs",
            type: "character varying(100)",
            maxLength: 100,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "Matricule",
            table: "Utilisateurs",
            type: "character varying(50)",
            maxLength: 50,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "Niveau",
            table: "Utilisateurs",
            type: "character varying(50)",
            maxLength: 50,
            nullable: false,
            defaultValue: "");

        migrationBuilder.CreateIndex(
            name: "IX_Utilisateurs_Matricule",
            table: "Utilisateurs",
            column: "Matricule",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_Utilisateurs_Matricule",
            table: "Utilisateurs");

        migrationBuilder.DropColumn(
            name: "Filiere",
            table: "Utilisateurs");

        migrationBuilder.DropColumn(
            name: "Matricule",
            table: "Utilisateurs");

        migrationBuilder.DropColumn(
            name: "Niveau",
            table: "Utilisateurs");
    }
}
