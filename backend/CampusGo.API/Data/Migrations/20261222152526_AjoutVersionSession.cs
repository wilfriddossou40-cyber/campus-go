using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

/// <inheritdoc />
public partial class _20261222152526_AjoutVersionSession : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(
            """
            ALTER TABLE "Utilisateurs"
                ADD COLUMN IF NOT EXISTS "VersionSession" integer NOT NULL DEFAULT 0;

            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM "Utilisateurs" WHERE "VersionSession" IS NULL
                ) THEN
                    RAISE EXCEPTION
                        'Cannot apply AjoutVersionSession: existing VersionSession values contain NULL.';
                END IF;
            END $$;

            ALTER TABLE "Utilisateurs"
                ALTER COLUMN "VersionSession" SET NOT NULL,
                ALTER COLUMN "VersionSession" DROP DEFAULT;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "VersionSession",
            table: "Utilisateurs");
    }
}
