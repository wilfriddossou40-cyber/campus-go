using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

/// <inheritdoc />
public partial class _20261222143754_AjoutChampsEtudiant : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(
            """
            ALTER TABLE "Utilisateurs"
                ADD COLUMN IF NOT EXISTS "Matricule" character varying(50),
                ADD COLUMN IF NOT EXISTS "Filiere" character varying(100),
                ADD COLUMN IF NOT EXISTS "Niveau" character varying(50);

            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1
                    FROM "Utilisateurs"
                    WHERE "Matricule" IS NULL OR btrim("Matricule") = ''
                       OR "Filiere" IS NULL OR btrim("Filiere") = ''
                       OR "Niveau" IS NULL OR btrim("Niveau") = ''
                ) THEN
                    RAISE EXCEPTION
                        'Cannot apply AjoutChampsEtudiant: existing users need Matricule, Filiere and Niveau values.';
                END IF;

                IF EXISTS (
                    SELECT 1 FROM "Utilisateurs"
                    GROUP BY "Matricule" HAVING count(*) > 1
                ) THEN
                    RAISE EXCEPTION
                        'Cannot apply AjoutChampsEtudiant: duplicate student Matricule values exist.';
                END IF;
            END $$;

            ALTER TABLE "Utilisateurs"
                ALTER COLUMN "Matricule" TYPE character varying(50),
                ALTER COLUMN "Filiere" TYPE character varying(100),
                ALTER COLUMN "Niveau" TYPE character varying(50),
                ALTER COLUMN "Matricule" SET NOT NULL,
                ALTER COLUMN "Filiere" SET NOT NULL,
                ALTER COLUMN "Niveau" SET NOT NULL;

            CREATE UNIQUE INDEX IF NOT EXISTS "IX_Utilisateurs_Matricule"
                ON "Utilisateurs" ("Matricule");
            """);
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
