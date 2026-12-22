using CampusGo.API.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class CampusGoApiFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = $"CampusGoTests-{Guid.NewGuid()}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        builder.ConfigureServices(services =>
        {
            services.RemoveDbContext<CampusGoDbContext>();
            services.AddDbContext<CampusGoDbContext>(options =>
                options.UseInMemoryDatabase(_databaseName));
        });
    }
}
