using AsikaGo.Api.Data;
using AsikaGo.Api.Features.Roadmap;
using AsikaGo.Api.Infrastructure;

namespace AsikaGo.Api.Features.Assistant;

public sealed record VoiceSessionRequest(string? Sdp, int? StepNumber = null);
public sealed record VoiceSessionResponse(string Sdp, int MaxDurationSeconds);
public sealed record VoiceDocument(Guid Id, string Name);

public static class VoiceSessionEndpoints
{
    public static IEndpointRouteBuilder MapVoiceSessionEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/assistant/voice-session", Create)
            .Produces<VoiceSessionResponse>().ProducesValidationProblem()
            .ProducesProblem(403).ProducesProblem(404).ProducesProblem(429).ProducesProblem(503);
        return app;
    }

    private static async Task<IResult> Create(HttpContext http, AppDbContext db, IConfiguration config,
        OpenAIClient openAI, VoiceSessionBudget budget, VoiceSessionRequest request, CancellationToken ct)
    {
        if (!config.GetValue<bool>("OpenAI:VoiceEnabled")) return Results.NotFound();
        if (!http.User.IsGoogleUser())
            return Results.Problem(statusCode: 403, detail: "Sign in with Google to use talk mode.");
        if (!Guid.TryParse(http.User.FindFirst("sub")?.Value, out var userId)) return Results.Unauthorized();
        if (string.IsNullOrWhiteSpace(request.Sdp) || request.Sdp.Length > 65536
            || !request.Sdp.StartsWith("v=0", StringComparison.Ordinal)
            || !request.Sdp.Contains("\nm=audio ", StringComparison.Ordinal))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["sdp"] = ["Provide a WebRTC audio SDP offer, up to 64 KB."] });
        if (request.StepNumber is < 1)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["stepNumber"] = ["Step number must be at least 1."] });

        var roadmap = await RoadmapData.LoadRoadmap(db, userId, ct);
        if (roadmap is null) return Results.Problem(statusCode: 404, detail: "You have no business profile yet.");
        RoadmapPromptContext context;
        try { context = await RoadmapPromptContext.BuildAsync(db, roadmap, request.StepNumber, ct); }
        catch (ArgumentOutOfRangeException)
        {
            return Results.Problem(statusCode: 404, detail: "This step is not in your roadmap.");
        }
        var documents = roadmap.Steps.SelectMany(s => s.Requirements).Select(r => new VoiceDocument(r.Requirement.Id, r.Requirement.Name))
            .DistinctBy(r => r.Id).ToList();
        if (documents.Count == 0) return Results.Problem(statusCode: 404, detail: "Your roadmap has no documents yet.");
        if (string.IsNullOrWhiteSpace(config["OpenAI:ApiKey"]))
            return Results.Problem(statusCode: 503, detail: "Talk mode is not configured yet.");
        if (!budget.TryReserve(userId))
            return Results.Problem(statusCode: 429, type: "voice-daily-limit", detail: "You can start up to 3 talk sessions each day. Please try again tomorrow.");

        http.Response.Headers.CacheControl = "no-store";
        try { return Results.Ok(await openAI.CreateVoiceSessionAsync(request.Sdp, context, documents, ct)); }
        catch (OpenAIException)
        {
            return Results.Problem(statusCode: 503, detail: "Talk mode could not connect. Please try again later.");
        }
    }
}

// shortcut: in-memory reservations reset on restart, use a shared store before running multiple API instances.
public sealed class VoiceSessionBudget(TimeProvider clock)
{
    private readonly Dictionary<Guid, int> _sessions = [];
    private DateOnly _day;
    public bool TryReserve(Guid userId)
    {
        lock (_sessions)
        {
            var today = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
            if (today != _day) { _sessions.Clear(); _day = today; }
            var used = _sessions.GetValueOrDefault(userId);
            if (used >= 3) return false;
            // Keep failed reservations: the provider may have created the session before its reply was lost.
            _sessions[userId] = used + 1;
            return true;
        }
    }
}
