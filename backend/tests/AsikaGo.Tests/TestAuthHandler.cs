using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AsikaGo.Tests;

// Signs every request in as a Supabase guest (anonymous sign-in), which counts as signed in.
public class TestAuthHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "Test";
    public static readonly Guid GuestId = new("33333333-3333-3333-3333-333333333333");

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        // X-Test-User lets a test act as a different user.
        var sub = Guid.TryParse(Request.Headers["X-Test-User"], out var id) ? id : GuestId;
        var google = Request.Headers["X-Test-Google"] == "true";
        var claims = new List<Claim> { new("sub", sub.ToString()), new("is_anonymous", google ? "false" : "true") };
        if (google)
        {
            claims.Add(new Claim("email", "test@example.test"));
            var provider = Request.Headers["X-Test-Provider"].FirstOrDefault() ?? "google";
            claims.Add(new Claim("app_metadata", System.Text.Json.JsonSerializer.Serialize(new { provider, providers = new[] { provider } })));
        }
        var identity = new ClaimsIdentity(claims, SchemeName);
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName)));
    }
}
