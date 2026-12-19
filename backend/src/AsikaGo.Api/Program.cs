using AsikaGo.Api.Data;
using AsikaGo.Api.Features.Assessment;
using AsikaGo.Api.Features.Assistant;
using AsikaGo.Api.Features.Me;
using AsikaGo.Api.Features.Roadmap;
using AsikaGo.Api.Infrastructure;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using System.Reflection;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();
builder.Services.AddSupabaseAuth(builder.Configuration);
builder.Services.AddAssistant();
builder.Services.AddHttpClient<IPhotoStorage, PhotoStorage>(http => http.Timeout = TimeSpan.FromSeconds(15));

// Render's proxy appends the caller's IP to X-Forwarded-For. Trust only that last hop, so the per-IP rate limit sees real callers.
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor;
    o.ForwardLimit = 1;
    o.KnownIPNetworks.Clear();
    o.KnownProxies.Clear();
});

builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(builder.Configuration.GetConnectionString("Default"))
    .UseSnakeCaseNamingConvention());

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:5173"];

// Every API call is preflighted (Authorization header). Without Max-Age, Chrome re-sends the
// preflight after 5 s, doubling the round trips to Render. 2 h is Chrome's cap.
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(allowedOrigins)
    .AllowAnyHeader()
    .AllowAnyMethod()
    .SetPreflightMaxAge(TimeSpan.FromHours(2))));

var app = builder.Build();

// The build-time OpenAPI generator runs this entry point with a mock server.
if (app.Environment.IsProduction() && Assembly.GetEntryAssembly()?.GetName().Name != "GetDocument.Insider"
    && string.IsNullOrWhiteSpace(app.Configuration["OpenAI:ApiKey"]))
    throw new InvalidOperationException("OpenAI:ApiKey is required in Production. Set OpenAI__ApiKey before starting the API.");

if (PikoAssistant.UsesFakeMode(app.Environment, app.Configuration))
    app.Logger.LogInformation("OpenAI fake mode is on.");

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapGet("/health", () => TypedResults.Ok(new { status = "ok" })).AllowAnonymous();

var api = app.MapGroup("/api").RequireAuthorization();
api.MapMeEndpoints();
api.MapAssessmentEndpoints();
api.MapBusinessProfileEndpoints();
api.MapRoadmapEndpoints();
api.MapDocumentPhotoEndpoints();
api.MapAssistantEndpoints();
api.MapVoiceSessionEndpoints();

app.Run();

public partial class Program;
