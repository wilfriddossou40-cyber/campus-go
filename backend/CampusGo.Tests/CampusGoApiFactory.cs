using System.Net;
using System.Text;
using CampusGo.API.Data;
using CampusGo.API.Configuration;
using CampusGo.API.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CampusGo.Tests;

public sealed class CampusGoApiFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = $"CampusGoTests-{Guid.NewGuid()}";
    public FakeFedaPayState FedaPay { get; } = new();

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
            services.Configure<FedaPayOptions>(options =>
            {
                options.SecretKey = "sk_test_campusgo";
                options.BaseUrl = "https://sandbox-api.fedapay.com";
                options.FrontendBaseUrl = "http://localhost:5173";
            });
            services.AddHttpClient<FedaPayService>()
                .ConfigurePrimaryHttpMessageHandler(() => new FakeFedaPayHandler(FedaPay));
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

public sealed class FakeFedaPayState
{
    public string TransactionStatus { get; set; } = "approved";
    public decimal TransactionAmount { get; set; } = 2500m;
}

internal sealed class FakeFedaPayHandler(FakeFedaPayState state) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request,
        CancellationToken cancellationToken)
    {
        var path = request.RequestUri!.AbsolutePath;
        var json = request.Method == HttpMethod.Post && path == "/v1/transactions"
            ? "{\"v1/transaction\":{\"id\":\"tx-campusgo-test\"}}"
            : request.Method == HttpMethod.Post && path.EndsWith("/token", StringComparison.Ordinal)
                ? "{\"token\":{\"url\":\"https://checkout.fedapay.com/campusgo-test\"}}"
                : request.Method == HttpMethod.Get && path.EndsWith("tx-campusgo-test", StringComparison.Ordinal)
                    ? $"{{\"v1/transaction\":{{\"id\":\"tx-campusgo-test\",\"status\":\"{state.TransactionStatus}\",\"amount\":{state.TransactionAmount},\"currency\":{{\"iso\":\"XOF\"}}}}}}"
                    : "{}";

        return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(json, Encoding.UTF8, "application/json")
        });
    }
}
