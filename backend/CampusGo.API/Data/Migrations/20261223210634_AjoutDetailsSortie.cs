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

        migrationBuilder.Sql(
            """
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'PublicConcerne'
                ) THEN
                    ALTER TABLE "Sorties"
                        ADD COLUMN "PublicConcerne" character varying(150);
                END IF;

                UPDATE "Sorties"
                SET "PublicConcerne" = 'Non renseigné'
                WHERE "PublicConcerne" IS NULL OR btrim("PublicConcerne") = '';

                ALTER TABLE "Sorties"
                    ALTER COLUMN "PublicConcerne" TYPE character varying(150),
                    ALTER COLUMN "PublicConcerne" SET NOT NULL;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'TypeSortie'
                ) THEN
                    ALTER TABLE "Sorties"
                        ADD COLUMN "TypeSortie" character varying(100);
                END IF;

                UPDATE "Sorties"
                SET "TypeSortie" = 'Non renseigné'
                WHERE "TypeSortie" IS NULL OR btrim("TypeSortie") = '';

                ALTER TABLE "Sorties"
                    ALTER COLUMN "TypeSortie" TYPE character varying(100),
                    ALTER COLUMN "TypeSortie" SET NOT NULL;
            END $$;
            """);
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
