using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

public partial class GestionTickets : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Tickets",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", Npgsql.EntityFrameworkCore.PostgreSQL.Metadata.NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                ReservationId = table.Column<int>(type: "integer", nullable: false),
                Numero = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                Matricule = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                Nom = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Prenom = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Filiere = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Niveau = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                SortieTitre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                DateSortie = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                HeureDepart = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                LieuDepart = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                MontantPaye = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                DateCreation = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Tickets", ticket => ticket.Id);
                table.ForeignKey(
                    name: "FK_Tickets_Reservations_ReservationId",
                    column: ticket => ticket.ReservationId,
                    principalTable: "Reservations",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(name: "IX_Tickets_Numero", table: "Tickets", column: "Numero", unique: true);
        migrationBuilder.CreateIndex(name: "IX_Tickets_ReservationId", table: "Tickets", column: "ReservationId", unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable(name: "Tickets");
}
