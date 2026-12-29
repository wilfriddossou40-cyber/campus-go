namespace CampusGo.API.Configuration;

public sealed class FedaPayOptions
{
    public string SecretKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://sandbox-api.fedapay.com";
    public string FrontendBaseUrl { get; set; } = "http://localhost:5173";
}
