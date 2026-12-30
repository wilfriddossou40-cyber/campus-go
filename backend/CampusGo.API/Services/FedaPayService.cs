using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using CampusGo.API.Configuration;
using CampusGo.API.Models;
using Microsoft.Extensions.Options;

namespace CampusGo.API.Services;

public sealed class FedaPayService(HttpClient client, IOptions<FedaPayOptions> options)
{
    private readonly FedaPayOptions _options = options.Value;

    public async Task<string> CreerTransactionAsync(
        Paiement paiement,
        Reservation reservation,
        string callbackUrl,
        CancellationToken cancellationToken = default)
    {
        VerifierConfiguration();
        if (paiement.Montant <= 0 || paiement.Montant != decimal.Truncate(paiement.Montant))
            throw new InvalidOperationException("Le montant FedaPay doit être un nombre entier positif en FCFA.");

        var request = new
        {
            description = $"Réservation {reservation.CodeReservation} — {reservation.Sortie.Titre}",
            amount = decimal.ToInt64(paiement.Montant),
            currency = new { iso = "XOF" },
            callback_url = callbackUrl,
            customer = new
            {
                firstname = reservation.Etudiant.Prenom,
                lastname = reservation.Etudiant.Nom,
                email = reservation.Etudiant.Email
            }
        };

        using var response = await EnvoyerAsync(
            HttpMethod.Post,
            "/v1/transactions",
            request,
            cancellationToken);
        using var document = await LireJsonAsync(response, cancellationToken);
        var transaction = TrouverObjet(document.RootElement, "v1/transaction", "transaction", "data");
        if (!transaction.TryGetProperty("id", out var id) || id.ValueKind is not (JsonValueKind.String or JsonValueKind.Number))
            throw new HttpRequestException("FedaPay n’a pas renvoyé l’identifiant de transaction.");

        return id.ToString();
    }

    public async Task<string> GenererUrlPaiementAsync(string identifiant, CancellationToken cancellationToken = default)
    {
        VerifierConfiguration();
        using var response = await EnvoyerAsync(
            HttpMethod.Post,
            $"/v1/transactions/{Uri.EscapeDataString(identifiant)}/token",
            body: null,
            cancellationToken);
        using var document = await LireJsonAsync(response, cancellationToken);
        var racine = document.RootElement;
        if (racine.TryGetProperty("url", out var url) && url.ValueKind == JsonValueKind.String)
            return VerifierUrl(url.GetString());
        var token = TrouverObjet(racine, "token", "data");
        if (token.TryGetProperty("url", out url) && url.ValueKind == JsonValueKind.String)
            return VerifierUrl(url.GetString());
        throw new HttpRequestException("FedaPay n’a pas renvoyé l’adresse de paiement.");
    }

    public async Task<string> LireStatutTransactionAsync(
        string identifiant,
        decimal montantAttendu,
        CancellationToken cancellationToken = default)
    {
        VerifierConfiguration();
        using var response = await EnvoyerAsync(
            HttpMethod.Get,
            $"/v1/transactions/{Uri.EscapeDataString(identifiant)}",
            body: null,
            cancellationToken);
        using var document = await LireJsonAsync(response, cancellationToken);
        var transaction = TrouverObjet(document.RootElement, "v1/transaction", "transaction", "data");
        if (!transaction.TryGetProperty("status", out var status) || status.ValueKind != JsonValueKind.String)
            throw new HttpRequestException("FedaPay n’a pas renvoyé le statut de transaction.");
        if (!transaction.TryGetProperty("amount", out var amount)
            || amount.ValueKind != JsonValueKind.Number
            || amount.GetDecimal() != montantAttendu)
            throw new HttpRequestException("Le montant confirmé par FedaPay ne correspond pas à la réservation.");
        if (transaction.TryGetProperty("currency", out var currency)
            && currency.ValueKind == JsonValueKind.Object
            && currency.TryGetProperty("iso", out var iso)
            && iso.ValueKind == JsonValueKind.String
            && !string.Equals(iso.GetString(), "XOF", StringComparison.OrdinalIgnoreCase))
            throw new HttpRequestException("La devise de la transaction FedaPay n’est pas XOF.");
        return status.GetString()!;
    }

    public async Task AnnulerTransactionAsync(string identifiant, CancellationToken cancellationToken = default)
    {
        VerifierConfiguration();
        using var response = await EnvoyerAsync(
            HttpMethod.Delete,
            $"/v1/transactions/{Uri.EscapeDataString(identifiant)}",
            body: null,
            cancellationToken);
    }

    private void VerifierConfiguration()
    {
        if (string.IsNullOrWhiteSpace(_options.SecretKey))
            throw new InvalidOperationException("La clé secrète FedaPay Sandbox n’est pas configurée.");
        if (!Uri.TryCreate(_options.BaseUrl, UriKind.Absolute, out var baseUri)
            || baseUri.Scheme != Uri.UriSchemeHttps)
            throw new InvalidOperationException("L’adresse API FedaPay doit être une URL HTTPS valide.");
    }

    private async Task<HttpResponseMessage> EnvoyerAsync(
        HttpMethod method,
        string chemin,
        object? body,
        CancellationToken cancellationToken)
    {
        var baseUrl = _options.BaseUrl.TrimEnd('/');
        using var request = new HttpRequestMessage(method, $"{baseUrl}{chemin}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.SecretKey);
        if (body is not null) request.Content = JsonContent.Create(body);
        var response = await client.SendAsync(request, cancellationToken);
        if (response.IsSuccessStatusCode) return response;

        var statusCode = response.StatusCode;
        var details = await response.Content.ReadAsStringAsync(cancellationToken);
        response.Dispose();
        throw new HttpRequestException(
            $"FedaPay a refusé la requête ({(int)statusCode}). {details}",
            inner: null,
            statusCode);
    }

    private static async Task<JsonDocument> LireJsonAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        var document = await JsonDocument.ParseAsync(
            await response.Content.ReadAsStreamAsync(cancellationToken),
            cancellationToken: cancellationToken);
        return document;
    }

    private static JsonElement TrouverObjet(JsonElement racine, params string[] noms)
    {
        foreach (var nom in noms)
        {
            if (racine.ValueKind == JsonValueKind.Object
                && racine.TryGetProperty(nom, out var valeur)
                && valeur.ValueKind == JsonValueKind.Object)
                return valeur;
        }
        return racine;
    }

    private static string VerifierUrl(string? valeur)
    {
        if (Uri.TryCreate(valeur, UriKind.Absolute, out var url)
            && url.Scheme == Uri.UriSchemeHttps
            && (url.Host.Equals("fedapay.com", StringComparison.OrdinalIgnoreCase)
                || url.Host.EndsWith(".fedapay.com", StringComparison.OrdinalIgnoreCase)
                || url.Host.Equals("fpay.li", StringComparison.OrdinalIgnoreCase)))
            return url.ToString();
        throw new HttpRequestException("FedaPay a renvoyé une adresse de paiement invalide.");
    }
}
