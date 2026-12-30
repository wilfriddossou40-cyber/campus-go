using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

public partial class RetraitPresence : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            INSERT INTO "Tickets" (
                "ReservationId", "Numero", "Matricule", "Nom", "Prenom", "Filiere", "Niveau",
                "SortieTitre", "DateSortie", "HeureDepart", "LieuDepart", "MontantPaye", "DateCreation")
            SELECT
                r."Id",
                'CG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
                u."Matricule", u."Nom", u."Prenom", u."Filiere", u."Niveau",
                s."Titre", s."DateSortie", s."HeureDebut", s."Lieu",
                CASE WHEN s."Prix" = 0 THEN 0 ELSE p."Montant" END, now()
            FROM "Reservations" r
            JOIN "Utilisateurs" u ON u."Id" = r."EtudiantId"
            JOIN "Sorties" s ON s."Id" = r."SortieId"
            LEFT JOIN "Paiements" p ON p."ReservationId" = r."Id"
            WHERE r."Statut" = 1 AND (s."Prix" = 0 OR p."Statut" = 1)
            ON CONFLICT ("ReservationId") DO NOTHING;
            """);

        migrationBuilder.Sql("""
            UPDATE "Tickets"
            SET "Numero" = 'CG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
            """);

        migrationBuilder.DropColumn(name: "Presence", table: "Reservations");
    }

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.AddColumn<int>(name: "Presence", table: "Reservations", type: "integer", nullable: true);
}
