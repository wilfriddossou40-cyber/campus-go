using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

/// <inheritdoc />
public partial class _20261222152526_AjoutVersionSession : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "VersionSession",
            table: "Utilisateurs",
            type: "integer",
            nullable: false,
            defaultValue: 0);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "VersionSession",
            table: "Utilisateurs");
    }
}
