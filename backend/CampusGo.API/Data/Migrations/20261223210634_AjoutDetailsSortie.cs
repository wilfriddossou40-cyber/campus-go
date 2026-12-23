using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

/// <inheritdoc />
public partial class _20261223210634_AjoutDetailsSortie : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>(
            name: "DateCreation",
            table: "Sorties",
            type: "timestamp with time zone",
            nullable: false,
            defaultValueSql: "CURRENT_TIMESTAMP");

        migrationBuilder.AddColumn<DateTime>(
            name: "DateModification",
            table: "Sorties",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<TimeOnly>(
            name: "HeureDebut",
            table: "Sorties",
            type: "time without time zone",
            nullable: false,
            defaultValue: new TimeOnly(0, 0, 0));

        migrationBuilder.AddColumn<TimeOnly>(
            name: "HeureFin",
            table: "Sorties",
            type: "time without time zone",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "PublicConcerne",
            table: "Sorties",
            type: "character varying(150)",
            maxLength: 150,
            nullable: false,
            defaultValue: "Non renseigné");

        migrationBuilder.AddColumn<string>(
            name: "TypeSortie",
            table: "Sorties",
            type: "character varying(100)",
            maxLength: 100,
            nullable: false,
            defaultValue: "Non renseigné");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "DateCreation",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "DateModification",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "HeureDebut",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "HeureFin",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "PublicConcerne",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "TypeSortie",
            table: "Sorties");
    }
}
