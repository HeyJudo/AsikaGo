using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace AsikaGo.Api.Features.Roadmap;

public interface IPhotoStorage
{
    Task Upload(string path, byte[] bytes, string contentType, CancellationToken ct);
    Task<string> Sign(string path, CancellationToken ct);
    Task<IReadOnlyDictionary<string, string>> SignMany(IReadOnlyList<string> paths, CancellationToken ct);
    Task Delete(string path, CancellationToken ct);
}

public sealed class PhotoStorage(HttpClient http, IConfiguration config) : IPhotoStorage
{
    private HttpRequestMessage Request(HttpMethod method, string path)
    {
        var key = config["Supabase:ServiceRoleKey"];
        if (string.IsNullOrWhiteSpace(key)) throw new HttpRequestException("Photo storage is not configured.");
        var request = new HttpRequestMessage(method, $"{config["Supabase:Url"]!.TrimEnd('/')}/storage/v1/{path}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", key);
        request.Headers.Add("apikey", key);
        return request;
    }

    public async Task Upload(string path, byte[] bytes, string contentType, CancellationToken ct)
    {
        using var request = Request(HttpMethod.Post, $"object/document-photos/{path}");
        request.Content = new ByteArrayContent(bytes);
        request.Content.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        using var response = await http.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
    }

    public async Task<string> Sign(string path, CancellationToken ct)
    {
        using var request = Request(HttpMethod.Post, $"object/sign/document-photos/{path}");
        request.Content = JsonContent.Create(new { expiresIn = 600 });
        using var response = await http.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        var signed = body.ValueKind == JsonValueKind.Object && body.TryGetProperty("signedURL", out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString() : null;
        return BuildSignedUrl(signed);
    }

    public async Task<IReadOnlyDictionary<string, string>> SignMany(IReadOnlyList<string> paths, CancellationToken ct)
    {
        if (paths.Count == 0) return new Dictionary<string, string>(StringComparer.Ordinal);
        using var request = Request(HttpMethod.Post, "object/sign/document-photos");
        request.Content = JsonContent.Create(new { expiresIn = 600, paths });
        using var response = await http.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        if (body.ValueKind != JsonValueKind.Array) throw new HttpRequestException("Invalid storage response.");
        var urls = new Dictionary<string, string>(paths.Count, StringComparer.Ordinal);
        foreach (var item in body.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.Object) throw new HttpRequestException("Invalid storage response.");
            if (item.TryGetProperty("error", out var error) && error.ValueKind != JsonValueKind.Null)
                throw new HttpRequestException("Invalid storage response.");
            var itemPath = item.TryGetProperty("path", out var p) && p.ValueKind == JsonValueKind.String ? p.GetString() : null;
            var signed = item.TryGetProperty("signedURL", out var u) && u.ValueKind == JsonValueKind.String ? u.GetString() : null;
            if (string.IsNullOrEmpty(itemPath)) throw new HttpRequestException("Invalid storage response.");
            urls[itemPath] = BuildSignedUrl(signed);
        }
        if (paths.Any(p => !urls.ContainsKey(p))) throw new HttpRequestException("Invalid storage response.");
        return urls;
    }

    private string BuildSignedUrl(string? signed)
    {
        if (signed is null || !signed.StartsWith("/object/sign/document-photos/", StringComparison.Ordinal))
            throw new HttpRequestException("Invalid storage response.");
        return $"{config["Supabase:Url"]!.TrimEnd('/')}/storage/v1{signed}";
    }

    public async Task Delete(string path, CancellationToken ct)
    {
        using var request = Request(HttpMethod.Delete, "object/document-photos");
        request.Content = JsonContent.Create(new { prefixes = new[] { path } });
        using var response = await http.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
    }
}
