namespace AsikaGo.Api.Features.Assistant;

// What the rest of the app knows about Piko's AI. Endpoints depend on this class, never on OpenAI.
// Subclasses: OpenAIClient calls the real API, FakePikoAssistant answers offline in development.
// AddAssistant picks one per request with UsesFakeMode.
public abstract class PikoAssistant
{
    public static readonly string[] BusinessTypes = ["Sole Proprietorship", "Partnership", "Corporation", "One Person Corporation"];
    public static readonly string[] Categories = ["Retail", "Food and Beverage", "Services"];

    // Development without an OpenAI key runs offline.
    public static bool UsesFakeMode(IWebHostEnvironment environment, IConfiguration config) =>
        environment.IsDevelopment() && string.IsNullOrWhiteSpace(config["OpenAI:ApiKey"]);

    // Shared by every subclass: model output is untrusted, so keep only values the knowledge base knows.
    public async Task<Extraction> ExtractAsync(string description, CancellationToken ct)
    {
        var answer = await ReadBusinessAsync(description, ct);
        return new Extraction(
            BusinessTypes.Contains(answer.BusinessType) ? answer.BusinessType : null,
            Categories.Contains(answer.Category) ? answer.Category : null);
    }

    // Each subclass decides how to read a business type and category from a description.
    protected abstract Task<Extraction> ReadBusinessAsync(string description, CancellationToken ct);

    public abstract Task<string> TranscribeAsync(Stream audio, string contentType, CancellationToken ct);

    public abstract Task<bool> IsFlaggedAsync(string question, CancellationToken ct);

    public abstract IAsyncEnumerable<AskChunk> AskAsync(
        string question, IReadOnlyList<ChatMessageDto> history, string context, string userId, CancellationToken ct);

    public abstract Task<VoiceSessionResponse> CreateVoiceSessionAsync(
        string sdp, RoadmapPromptContext context, IReadOnlyList<VoiceDocument> documents, CancellationToken ct);
}

// Offline Piko for local development without an OpenAI key: fixed answers, no network.
public sealed class FakePikoAssistant : PikoAssistant
{
    private static readonly AskChunk[] Answer =
        [new("Placeholder "), new("answer "), new("stream."), new(null, Incomplete: false)];

    protected override Task<Extraction> ReadBusinessAsync(string description, CancellationToken ct) =>
        Task.FromResult(new Extraction("Sole Proprietorship", "Retail"));

    public override Task<string> TranscribeAsync(Stream audio, string contentType, CancellationToken ct) =>
        Task.FromResult("May sarili akong tindahan ng damit, ako lang ang may-ari.");

    public override Task<bool> IsFlaggedAsync(string question, CancellationToken ct) => Task.FromResult(false);

    public override IAsyncEnumerable<AskChunk> AskAsync(
        string question, IReadOnlyList<ChatMessageDto> history, string context, string userId, CancellationToken ct) =>
        Answer.ToAsyncEnumerable();

    // Talk mode needs a real OpenAI session.
    public override Task<VoiceSessionResponse> CreateVoiceSessionAsync(
        string sdp, RoadmapPromptContext context, IReadOnlyList<VoiceDocument> documents, CancellationToken ct) =>
        Task.FromException<VoiceSessionResponse>(new OpenAIException("Voice is not configured."));
}
