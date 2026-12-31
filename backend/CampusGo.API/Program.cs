using System.Text.Json.Serialization;
using CampusGo.API.Authentication;
using CampusGo.API.Configuration;
using CampusGo.API.Data;
using CampusGo.API.Models;
using CampusGo.API.Services;
using CampusGo.API.Tools;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddScoped<IPasswordHasher<Utilisateur>, PasswordHasher<Utilisateur>>();
builder.Services.AddSingleton<IStockageImagesSorties, StockageImagesSorties>();
builder.Services.AddAuthentificationCampusGo();
builder.Services.Configure<FedaPayOptions>(builder.Configuration.GetSection("FedaPay"));
builder.Services.AddHttpClient<FedaPayService>();
builder.Services.AddScoped<TicketService>();

var connectionString = builder.Configuration.GetConnectionString("CampusGoConnection")
    ?? throw new InvalidOperationException("Connection string 'CampusGoConnection' is not configured.");

builder.Services.AddDbContext<CampusGoDbContext>(options =>
    options.UseNpgsql(connectionString));

var app = builder.Build();

var stockageImages = app.Services.GetRequiredService<IStockageImagesSorties>();
stockageImages.PreparerDossier();

if (args.Contains("--creer-organisateur", StringComparer.OrdinalIgnoreCase))
{
    if (!app.Environment.IsDevelopment())
    {
        Console.Error.WriteLine("La création locale d'un organisateur est autorisée uniquement en environnement Development.");
        return;
    }

    await ProvisionnementOrganisateur.ExecuterAsync(app.Services);
    return;
}

if (args.Contains("--importer-sorties-accueil", StringComparer.OrdinalIgnoreCase))
{
    if (!app.Environment.IsDevelopment())
    {
        Console.Error.WriteLine("L’importation des sorties d’accueil est autorisée uniquement en environnement Development.");
        return;
    }

    await ImportationSortiesAccueil.ExecuterAsync(app.Services, app.Environment);
    return;
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(stockageImages.DossierRacine),
    RequestPath = StockageImagesSorties.PrefixePublic.TrimEnd('/')
});
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

app.MapGet("/weatherforecast", () =>
{
    var forecast =  Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast
        (
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        ))
        .ToArray();
    return forecast;
})
.WithName("GetWeatherForecast")
.AllowAnonymous();

app.Run();

record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}

public partial class Program;
