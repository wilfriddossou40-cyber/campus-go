using CampusGo.API.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class CampusGoApiFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = $"CampusGoTests-{Guid.NewGuid()}";

    public string RepertoireImages { get; } = Path.Combine(
        Path.GetTempPath(),
        "CampusGoTests-Images",
        Guid.NewGuid().ToString("N"));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, configuration) =>
        {
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Stockage:RepertoireImages"] = RepertoireImages
            });
        });

        builder.ConfigureServices(services =>
        {
            services.RemoveDbContext<CampusGoDbContext>();
            services.AddDbContext<CampusGoDbContext>(options =>
                options.UseInMemoryDatabase(_databaseName));
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (!disposing || !Directory.Exists(RepertoireImages))
        {
            return;
        }

        try
        {
            Directory.Delete(RepertoireImages, recursive: true);
        }
        catch (IOException)
        {
        }
        catch (UnauthorizedAccessException)
        {
        }
    }
}
