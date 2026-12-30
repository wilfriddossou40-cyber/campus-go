using CampusGo.API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CampusGo.API.Data.Migrations;

[DbContext(typeof(CampusGoDbContext))]
[Migration("20261229160000_CodesTicketsLisiblesEtGratuits")]
partial class CodesTicketsLisiblesEtGratuits
{
    protected override void BuildTargetModel(ModelBuilder modelBuilder) =>
        modelBuilder.HasAnnotation("ProductVersion", "11.0.1");
}
