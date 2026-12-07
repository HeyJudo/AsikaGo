using Microsoft.AspNetCore.Authentication.JwtBearer;
using System.Security.Claims;
using System.Text.Json;

namespace AsikaGo.Api.Infrastructure;

public static class AuthExtensions
{
    internal static bool IsGoogleUser(this ClaimsPrincipal user)
    {
        if (user.FindFirst("is_anonymous")?.Value != "false"
            || string.IsNullOrWhiteSpace(user.FindFirst("email")?.Value)) return false;
        try
        {
            // Linked guests may retain their original provider; accept Google in the signed providers list too.
            using var metadata = JsonDocument.Parse(user.FindFirst("app_metadata")?.Value ?? "{}");
            var root = metadata.RootElement;
            return root.ValueKind == JsonValueKind.Object &&
                ((root.TryGetProperty("provider", out var provider) && provider.ValueKind == JsonValueKind.String && provider.GetString() == "google")
                || (root.TryGetProperty("providers", out var providers) && providers.ValueKind == JsonValueKind.Array
                    && providers.EnumerateArray().Any(p => p.ValueKind == JsonValueKind.String && p.GetString() == "google")));
        }
        catch (JsonException) { return false; }
    }

    public static IServiceCollection AddSupabaseAuth(this IServiceCollection services, IConfiguration config)
    {
        var supabaseUrl = config["Supabase:Url"]
            ?? throw new InvalidOperationException("Supabase:Url is not configured.");

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.Authority = $"{supabaseUrl}/auth/v1";
                options.Audience = "authenticated";
                options.MapInboundClaims = false;
            });

        services.AddAuthorization();

        return services;
    }
}
