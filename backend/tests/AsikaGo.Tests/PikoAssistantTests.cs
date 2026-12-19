using AsikaGo.Api.Features.Assistant;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace AsikaGo.Tests;

public class PikoAssistantTests
{
    [Fact]
    public async Task ExtractAsync_AnySubclass_DropsValuesTheKnowledgeBaseDoesNotKnow()
    {
        PikoAssistant piko = new InventingPiko();

        var answer = await piko.ExtractAsync("anything", CancellationToken.None);

        Assert.Null(answer.BusinessType);
        Assert.Null(answer.Category);
    }

    [Fact]
    public void DevelopmentWithoutKey_GetsFakePiko()
    {
        using var factory = new AssistantFactory();
        // An empty key overrides any key from this machine's user secrets.
        using var noKey = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["OpenAI:ApiKey"] = "" })));

        Assert.IsType<FakePikoAssistant>(noKey.Services.GetRequiredService<PikoAssistant>());
    }

    [Fact]
    public void WithKey_GetsOpenAIPiko()
    {
        using var factory = new AssistantFactory();

        Assert.IsType<OpenAIClient>(factory.Services.GetRequiredService<PikoAssistant>());
    }

    // A subclass whose model invents values. It inherits ExtractAsync, so the shared rule still applies.
    private sealed class InventingPiko : PikoAssistant
    {
        protected override Task<Extraction> ReadBusinessAsync(string description, CancellationToken ct) =>
            Task.FromResult(new Extraction("Cooperative", "Mining"));

        public override Task<string> TranscribeAsync(Stream audio, string contentType, CancellationToken ct) =>
            throw new NotSupportedException();

        public override Task<bool> IsFlaggedAsync(string question, CancellationToken ct) => throw new NotSupportedException();

        public override IAsyncEnumerable<AskChunk> AskAsync(
            string question, IReadOnlyList<ChatMessageDto> history, string context, string userId, CancellationToken ct) =>
            throw new NotSupportedException();

        public override Task<VoiceSessionResponse> CreateVoiceSessionAsync(
            string sdp, RoadmapPromptContext context, IReadOnlyList<VoiceDocument> documents, CancellationToken ct) =>
            throw new NotSupportedException();
    }
}
