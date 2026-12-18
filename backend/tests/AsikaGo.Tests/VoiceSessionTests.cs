using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using AsikaGo.Api.Features.Assistant;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace AsikaGo.Tests;

public class VoiceFactory : AssistantFactory
{
    public bool Enabled { get; init; } = true;
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("OpenAI:VoiceEnabled", Enabled.ToString());
        builder.UseSetting("OpenAI:VoiceModel", "test-live");
    }
}

public class VoiceSessionTests
{
    private const string Offer = "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n";
    private const string Answer = "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=setup:active\r\n";

    private static HttpClient Client(AssistantFactory factory, Guid? user = null, bool google = true)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", (user ?? Guid.NewGuid()).ToString());
        client.DefaultRequestHeaders.Add("X-Forwarded-For", $"10.5.{Random.Shared.Next(256)}.{Random.Shared.Next(256)}");
        if (google) client.DefaultRequestHeaders.Add("X-Test-Google", "true");
        return client;
    }

    private static HttpResponseMessage Session() => new(HttpStatusCode.Created)
    {
        Content = JsonContent.Create(new { session = new { id = "live_test" }, transport = new { type = "webrtc", sdp = Answer } }),
    };

    private static async Task<(Guid User, Guid Requirement)> Seed(AssistantFactory factory)
    {
        var user = Guid.NewGuid();
        using var client = Client(factory, user);
        await client.GetAsync("/api/me");
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var step = Guid.NewGuid();
        var requirement = Guid.NewGuid();
        db.RegistrationSteps.Add(new RegistrationStep { Id = step, Name = "Voice step", Agency = "Barangay", Description = "Test", Actions = "Bring your ID." });
        db.Requirements.Add(new Requirement { Id = requirement, StepId = step, Name = "Voice test ID", Description = "Government-issued ID." });
        db.RoadmapRules.AddRange(
            new RoadmapRule { Id = Guid.NewGuid(), StepId = step, SortOrder = 1, Effect = RoadmapRuleEffect.Include },
            new RoadmapRule { Id = Guid.NewGuid(), StepId = step, RequirementId = requirement, SortOrder = 1, Effect = RoadmapRuleEffect.Include });
        await db.SaveChangesAsync();
        (await client.PutAsJsonAsync("/api/business-profile", new
        {
            businessType = "Sole Proprietorship", categoryId = db.BusinessCategories.First().Id, registrationStatus = "Started",
        })).EnsureSuccessStatusCode();
        return (user, requirement);
    }

    [Fact]
    public async Task GroundedLiveSession_UsesConfiguredModelAndOwnDocuments_ReturnsOnlySdpAndDuration()
    {
        using var factory = new VoiceFactory();
        factory.OpenAI.Respond = Session;
        var (user, requirement) = await Seed(factory);
        string context;
        var excludedId = Guid.NewGuid();
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            context = (await RoadmapPromptContext.LoadAsync(db, user, 1, default))!.Text;
            db.Requirements.Add(new Requirement { Id = excludedId, StepId = db.RegistrationSteps.First().Id, Name = "Excluded foreign document" });
            await db.SaveChangesAsync();
        }
        using var client = Client(factory, user);
        using var response = await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer, stepNumber = 1 });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var answer = (await response.Content.ReadFromJsonAsync<VoiceSessionResponse>())!;
        Assert.Equal(Answer, answer.Sdp);
        Assert.Equal(180, answer.MaxDurationSeconds);
        Assert.True(response.Headers.CacheControl!.NoStore);
        var sent = Assert.Single(factory.OpenAI.Requests);
        Assert.Equal("/v1/live/sessions", sent.Request.RequestUri!.AbsolutePath);
        using var body = JsonDocument.Parse(sent.Body);
        var session = body.RootElement.GetProperty("session");
        Assert.Equal("test-live", session.GetProperty("model").GetString());
        Assert.False(session.GetProperty("store").GetBoolean());
        Assert.Contains(context, session.GetProperty("instructions").GetString());
        var backend = session.GetProperty("delegation").GetProperty("responses");
        Assert.Contains(context, backend.GetProperty("instructions").GetString());
        var tool = Assert.Single(backend.GetProperty("tools").EnumerateArray());
        Assert.Equal("check_document", tool.GetProperty("name").GetString());
        var allowed = tool.GetProperty("parameters").GetProperty("properties").GetProperty("requirementId").GetProperty("enum");
        Assert.Contains(allowed.EnumerateArray(), id => id.GetString() == requirement.ToString());
        Assert.DoesNotContain(excludedId.ToString(), sent.Body);
        Assert.DoesNotContain("Excluded foreign document", sent.Body);
        var events = session.GetProperty("client").GetProperty("data_channel").GetProperty("allowed_client_events").EnumerateArray().Select(e => e.GetString()).ToArray();
        Assert.DoesNotContain("session.update", events);
        Assert.Equal(Offer, body.RootElement.GetProperty("transport").GetProperty("sdp").GetString());
        Assert.DoesNotContain("sk-test-secret", await response.Content.ReadAsStringAsync());
        Assert.DoesNotContain(factory.Logs, line => line.Contains(Offer) || line.Contains("Government-issued ID."));
    }

    [Fact]
    public async Task LargeRoadmap_KeepsToolDescriptionShort_AndListsDocumentsInInstructions()
    {
        using var factory = new VoiceFactory();
        factory.OpenAI.Respond = Session;
        var user = Guid.NewGuid();
        using var client = Client(factory, user);
        await client.GetAsync("/api/me");
        var requirementIds = new List<Guid>(60);
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var step = Guid.NewGuid();
            db.RegistrationSteps.Add(new RegistrationStep { Id = step, Name = "Large step", Agency = "BPLD", Description = "Test", Actions = "Submit forms." });
            db.RoadmapRules.Add(new RoadmapRule { Id = Guid.NewGuid(), StepId = step, SortOrder = 1, Effect = RoadmapRuleEffect.Include });
            for (var i = 0; i < 60; i++)
            {
                var id = Guid.NewGuid();
                requirementIds.Add(id);
                db.Requirements.Add(new Requirement { Id = id, StepId = step, Name = $"Pasig registration requirement document {i:D2}" });
                db.RoadmapRules.Add(new RoadmapRule { Id = Guid.NewGuid(), StepId = step, RequirementId = id, SortOrder = i + 1, Effect = RoadmapRuleEffect.Include });
            }
            await db.SaveChangesAsync();
            (await client.PutAsJsonAsync("/api/business-profile", new
            {
                businessType = "Sole Proprietorship", categoryId = db.BusinessCategories.First().Id, registrationStatus = "Started",
            })).EnsureSuccessStatusCode();
        }

        using var response = await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var sent = Assert.Single(factory.OpenAI.Requests);
        using var body = JsonDocument.Parse(sent.Body);
        var session = body.RootElement.GetProperty("session");
        var sessionInstructions = session.GetProperty("instructions").GetString()!;
        var backend = session.GetProperty("delegation").GetProperty("responses");
        var backendInstructions = backend.GetProperty("instructions").GetString()!;
        var tool = Assert.Single(backend.GetProperty("tools").EnumerateArray());
        var description = tool.GetProperty("description").GetString()!;
        Assert.True(description.Length <= 1024, $"Expected tool description <= 1024 chars, got {description.Length}.");

        var allowed = tool.GetProperty("parameters").GetProperty("properties").GetProperty("requirementId")
            .GetProperty("enum").EnumerateArray().Select(e => e.GetString()).ToHashSet();
        foreach (var id in requirementIds)
        {
            var text = id.ToString();
            Assert.Contains(text, allowed);
            Assert.Contains(text, sessionInstructions);
            Assert.Contains(text, backendInstructions);
        }
    }

    [Fact]
    public async Task Disabled_Returns404_AndMeReportsFlag()
    {
        using var factory = new VoiceFactory { Enabled = false };
        using var client = Client(factory);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
        var me = await client.GetFromJsonAsync<JsonElement>("/api/me");
        Assert.False(me.GetProperty("voiceEnabled").GetBoolean());
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Fact]
    public async Task Guest_Returns403_AndEnabledFlagRemainsDiscoverable()
    {
        using var factory = new VoiceFactory();
        using var client = Client(factory, google: false);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
        Assert.True((await client.GetFromJsonAsync<JsonElement>("/api/me")).GetProperty("voiceEnabled").GetBoolean());
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Fact]
    public async Task PermanentAccountWithoutGoogle_Returns403()
    {
        using var factory = new VoiceFactory();
        using var client = Client(factory);
        client.DefaultRequestHeaders.Add("X-Test-Provider", "email");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Theory]
    [InlineData("")]
    [InlineData("not SDP")]
    [InlineData("v=0\r\nm=video 9 RTP/AVP 96\r\n")]
    public async Task InvalidSdp_Returns400(string sdp)
    {
        using var factory = new VoiceFactory();
        using var client = Client(factory);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp })).StatusCode);
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Fact]
    public async Task NoProfile_Returns404()
    {
        using var factory = new VoiceFactory();
        using var client = Client(factory);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Fact]
    public async Task FourthSession_Returns429_WithoutCallingProviderAgain()
    {
        using var factory = new VoiceFactory();
        factory.OpenAI.Respond = Session;
        var (user, _) = await Seed(factory);
        using var client = Client(factory, user);
        for (var i = 0; i < 3; i++)
            Assert.Equal(HttpStatusCode.OK,
                (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
        using var fourth = await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer });
        Assert.Equal(HttpStatusCode.TooManyRequests, fourth.StatusCode);
        var problem = await fourth.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("voice-daily-limit", problem.GetProperty("type").GetString());
        Assert.Equal(3, factory.OpenAI.Requests.Count);
    }

    [Theory]
    [InlineData(429)]
    [InlineData(503)]
    public async Task ProviderFailure_Returns503_AndDoesNotRetrySessionCreation(int status)
    {
        using var factory = new VoiceFactory();
        factory.OpenAI.Respond = () => FakeOpenAI.Error((HttpStatusCode)status, "server_is_overloaded", "0");
        var (user, _) = await Seed(factory);
        using var client = Client(factory, user);
        Assert.Equal(HttpStatusCode.ServiceUnavailable,
            (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
        Assert.Single(factory.OpenAI.Requests);
    }

    [Fact]
    public async Task MalformedProviderResponse_Returns503()
    {
        using var factory = new VoiceFactory();
        factory.OpenAI.Respond = () => new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{}", Encoding.UTF8, "application/json") };
        var (user, _) = await Seed(factory);
        using var client = Client(factory, user);
        Assert.Equal(HttpStatusCode.ServiceUnavailable,
            (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
    }

    [Fact]
    public async Task ProviderTimeout_Returns503_AndKeepsDailyReservations()
    {
        using var factory = new VoiceFactory();
        factory.OpenAI.Respond = () => throw new TaskCanceledException("Provider timed out");
        var (user, _) = await Seed(factory);
        using var client = Client(factory, user);
        for (var i = 0; i < 4; i++)
            Assert.Equal(i < 3 ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.TooManyRequests,
                (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer })).StatusCode);
        Assert.Equal(3, factory.OpenAI.Requests.Count);
    }

    [Fact]
    public async Task OversizedOfferAndInvalidStep_AreRejectedWithoutProviderCalls()
    {
        using var factory = new VoiceFactory();
        var (user, _) = await Seed(factory);
        using var client = Client(factory, user);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer + new string('x', 65536) })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer, stepNumber = 0 })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsJsonAsync("/api/assistant/voice-session", new { sdp = Offer, stepNumber = 999 })).StatusCode);
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Fact]
    public void DailyBudget_IsAtomic_ResetsAtUtcMidnight_AndSeparatesUsers()
    {
        var clock = new Clock();
        var budget = new VoiceSessionBudget(clock);
        var user = Guid.NewGuid();
        var accepted = 0;
        Parallel.For(0, 20, _ => { if (budget.TryReserve(user)) Interlocked.Increment(ref accepted); });
        Assert.Equal(3, accepted);
        Assert.True(budget.TryReserve(Guid.NewGuid()));
        clock.Now = clock.Now.AddDays(1);
        Assert.True(budget.TryReserve(user));
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = new(2026, 12, 7, 12, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }
}
