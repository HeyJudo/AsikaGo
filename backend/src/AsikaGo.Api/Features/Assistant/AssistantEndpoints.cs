using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using AsikaGo.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;

namespace AsikaGo.Api.Features.Assistant;

public sealed record ExtractRequest(string? Description);

public sealed record ExtractResponse(string? BusinessType, Guid? CategoryId);


public sealed record AskRequest(string? Question, int? StepNumber, List<ChatMessageDto>? History);

public sealed record ChatMessageDto(string? Role, string? Text);

public sealed record AssistantDeltaPayload(string Text);

public sealed record AssistantDonePayload(bool Incomplete);

public sealed record AssistantErrorPayload(string Message);

public static partial class AssistantEndpoints
{
    private const int MaxDescriptionLength = 1000;
    private const int MaxQuestionLength = 1000;
    private const int MaxHistoryItems = 6;
    private const int MaxHistoryTextLength = 2000;
    private const string FlaggedRefusal = "Pasensya na, hindi ko masasagot iyan. Pero matutulungan kita sa iyong registration roadmap.";

    public static IServiceCollection AddAssistant(this IServiceCollection services)
    {
        // Endpoints ask for PikoAssistant and get one of its subclasses, chosen per request.
        // OpenAIClient stays the typed client name, so tests can swap its HTTP handler.
        services.AddHttpClient<OpenAIClient>((sp, http) => OpenAIClient.Configure(http, sp.GetRequiredService<IConfiguration>()));
        services.AddSingleton<FakePikoAssistant>();
        services.AddTransient<PikoAssistant>(sp =>
            PikoAssistant.UsesFakeMode(sp.GetRequiredService<IWebHostEnvironment>(), sp.GetRequiredService<IConfiguration>())
                ? sp.GetRequiredService<FakePikoAssistant>()
                : sp.GetRequiredService<OpenAIClient>());
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<AudioUsageBudget>();
        services.AddSingleton<VoiceSessionBudget>();

        // D21 guardrails, in memory: they reset when the API restarts, the OpenAI project spend limit is the backstop.
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = (context, _) => new ValueTask(TypedResults.Problem(
                "You've asked the assistant too many times. Please wait a bit and try again.",
                statusCode: StatusCodes.Status429TooManyRequests,
                title: "Too many requests").ExecuteAsync(context.HttpContext));

            options.GlobalLimiter = PartitionedRateLimiter.CreateChained(
                Limit(ctx => ctx.User.FindFirst("sub")?.Value, 20, TimeSpan.FromMinutes(1)),
                Limit(ctx => ctx.User.FindFirst("sub")?.Value, 200, TimeSpan.FromDays(1)),
                Limit(ctx => ctx.Connection.RemoteIpAddress?.ToString(), 60, TimeSpan.FromMinutes(1)));
        });

        return services;
    }

    // Only /api/assistant is limited; every other route gets no limiter.
    private static PartitionedRateLimiter<HttpContext> Limit(Func<HttpContext, string?> key, int permits, TimeSpan window) =>
        PartitionedRateLimiter.Create<HttpContext, string>(ctx => ctx.Request.Path.StartsWithSegments("/api/assistant")
            ? RateLimitPartition.GetFixedWindowLimiter(key(ctx) ?? "unknown", _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = window,
            })
            : RateLimitPartition.GetNoLimiter("none"));

    public static IEndpointRouteBuilder MapAssistantEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/assistant");

        group.MapPost("/extract", Extract)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);
        group.MapPost("/transcribe", Transcribe)
            .AddOpenApiOperationTransformer((operation, _, _) =>
            {
                operation.RequestBody = new OpenApiRequestBody
                {
                    Required = true,
                    Content = new Dictionary<string, OpenApiMediaType>
                    {
                        ["multipart/form-data"] = new()
                        {
                            Schema = new OpenApiSchema
                            {
                                Type = JsonSchemaType.Object,
                                Required = new HashSet<string> { "file" },
                                Properties = new Dictionary<string, IOpenApiSchema>
                                {
                                    ["file"] = new OpenApiSchema { Type = JsonSchemaType.String, Format = "binary" },
                                },
                            },
                        },
                    },
                };
                return Task.CompletedTask;
            })
            .Produces<TranscribeResponse>()
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);
        group.MapPost("/ask", Ask)
            .RequireAuthorization()
            .Produces<AssistantDeltaPayload>(StatusCodes.Status200OK, contentType: "text/event-stream")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        return app;
    }

    private static async Task<Results<Ok<ExtractResponse>, ValidationProblem, ProblemHttpResult>> Extract(
        ExtractRequest request, PikoAssistant piko, AppDbContext db, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Description))
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["description"] = ["Please describe your business."] });
        if (request.Description.Length > MaxDescriptionLength)
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["description"] = [$"Please keep it to {MaxDescriptionLength} characters or less."] });

        Extraction answer;
        try
        {
            answer = await piko.ExtractAsync(request.Description, ct);
        }
        catch (OpenAIException)
        {
            return TypedResults.Problem(
                "The assistant is not available right now. You can fill in the form yourself.",
                statusCode: StatusCodes.Status503ServiceUnavailable,
                title: "Assistant unavailable");
        }

        // ExtractAsync already dropped values the knowledge base does not know.
        var categoryId = answer.Category is null ? null : await db.BusinessCategories
            .Where(c => c.Name == answer.Category)
            .Select(c => (Guid?)c.Id)
            .FirstOrDefaultAsync(ct);

        return TypedResults.Ok(new ExtractResponse(answer.BusinessType, categoryId));
    }

    private static async Task<IResult> Ask(
        AskRequest request, HttpContext httpContext, PikoAssistant piko, AppDbContext db, CancellationToken ct)
    {
        var errors = new Dictionary<string, List<string>>();

        void AddError(string key, string message)
        {
            if (!errors.TryGetValue(key, out var list))
            {
                list = [];
                errors[key] = list;
            }
            list.Add(message);
        }

        if (string.IsNullOrWhiteSpace(request.Question))
        {
            AddError("question", "Please enter a question.");
        }
        else if (request.Question.Length > MaxQuestionLength)
        {
            AddError("question", $"Please keep your question to {MaxQuestionLength} characters or less.");
        }

        // Assumption: Step numbers start at 1
        if (request.StepNumber is not null && request.StepNumber < 1)
        {
            AddError("stepNumber", "Step number must be at least 1.");
        }

        if (request.History is not null)
        {
            if (request.History.Count > MaxHistoryItems)
            {
                AddError("history", $"Please keep history to {MaxHistoryItems} messages at most.");
            }
            else
            {
                for (var i = 0; i < request.History.Count; i++)
                {
                    var msg = request.History[i];
                    if (msg is null)
                    {
                        AddError($"history[{i}]", "Message cannot be null.");
                        continue;
                    }

                    if (msg.Role is not ("user" or "assistant"))
                    {
                        AddError($"history[{i}].role", "Role must be 'user' or 'assistant'.");
                    }

                    var text = msg.Text ?? string.Empty;
                    if (text.Length > MaxHistoryTextLength)
                    {
                        AddError($"history[{i}].text", $"Message text must be {MaxHistoryTextLength} characters or less.");
                    }
                }
            }
        }

        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors.ToDictionary(kv => kv.Key, kv => kv.Value.ToArray()));
        }

        if (!Guid.TryParse(httpContext.User.FindFirst("sub")?.Value, out var userId))
            return TypedResults.Unauthorized();

        RoadmapPromptContext? context;
        try
        {
            context = await RoadmapPromptContext.LoadAsync(db, userId, request.StepNumber, ct);
        }
        catch (ArgumentOutOfRangeException)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                detail: "Step not found in your roadmap.");
        }

        if (context is null)
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                detail: "You have no business profile yet.");

        bool flagged;
        try
        {
            flagged = await piko.IsFlaggedAsync(request.Question!, ct);
        }
        catch (OpenAIException)
        {
            return AssistantUnavailable();
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            return Results.Empty;
        }

        // A flagged question never reaches the model: it gets the refusal as a normal answer (Sprint 5 §4).
        var chunks = flagged
            ? new AskChunk[] { new(FlaggedRefusal), new(null) }.ToAsyncEnumerable()
            : piko.AskAsync(request.Question!, request.History ?? [], context.Text, userId.ToString(), ct);
        var enumerator = chunks.GetAsyncEnumerator(ct);
        bool hasFirst;
        var streamStarted = false;
        try
        {
            // Pull the first chunk before answering, so a failure up to here is still a 503 (D21).
            hasFirst = await enumerator.MoveNextAsync();
            streamStarted = true;
        }
        catch (OpenAIException)
        {
            return AssistantUnavailable();
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            return Results.Empty;
        }
        finally
        {
            if (!streamStarted)
                await enumerator.DisposeAsync();
        }

        httpContext.Response.Headers.CacheControl = "no-cache";

        return TypedResults.Stream(async stream =>
        {
            await using (enumerator)
            {
                await using var writer = new StreamWriter(stream, new UTF8Encoding(false), leaveOpen: true);

                async Task WriteChunkAsync(AskChunk chunk)
                {
                    if (chunk.Text is not null)
                        await WriteEventAsync(writer, "delta", new AssistantDeltaPayload(chunk.Text));
                    else
                        await WriteEventAsync(writer, "done", new AssistantDonePayload(chunk.Incomplete));
                }

                try
                {
                    if (hasFirst)
                    {
                        await WriteChunkAsync(enumerator.Current);
                        while (!ct.IsCancellationRequested && await enumerator.MoveNextAsync())
                        {
                            await WriteChunkAsync(enumerator.Current);
                        }
                    }
                }
                catch (OpenAIException)
                {
                    if (!ct.IsCancellationRequested)
                        await WriteEventAsync(writer, "error", new AssistantErrorPayload("The assistant stopped answering. Please try again."));
                }
                catch (OperationCanceledException) when (ct.IsCancellationRequested)
                {
                    // Client disconnected quietly
                }
            }
        }, contentType: "text/event-stream");
    }

    private static ProblemHttpResult AssistantUnavailable() =>
        TypedResults.Problem(
            "The assistant is not available right now. Please try again.",
            statusCode: StatusCodes.Status503ServiceUnavailable,
            title: "Assistant unavailable");

    private static async Task WriteEventAsync(StreamWriter writer, string eventName, object payload)
    {
        await writer.WriteAsync("event: " + eventName + "\n");
        var json = JsonSerializer.Serialize(payload, JsonSerializerOptions.Web);
        await writer.WriteAsync("data: " + json + "\n\n");
        await writer.FlushAsync();
    }
}
