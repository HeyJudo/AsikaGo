using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using AsikaGo.Api.Features.Assistant;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.Mvc.Testing;

namespace AsikaGo.Tests;

public class TranscriptionTests
{
    private static HttpClient Client(AssistantFactory factory)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", Guid.NewGuid().ToString());
        client.DefaultRequestHeaders.Add("X-Forwarded-For", $"10.1.{Random.Shared.Next(256)}.{Random.Shared.Next(256)}");
        return client;
    }

    private static MultipartFormDataContent Audio(
        string fixture = "transcribe.webm", string contentType = "audio/webm", byte[]? bytes = null, string field = "file")
    {
        var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes ?? File.ReadAllBytes(Path.Combine(AppContext.BaseDirectory, "Fixtures", fixture)));
        file.Headers.ContentType = MediaTypeHeaderValue.Parse(contentType);
        form.Add(file, field, fixture);
        return form;
    }

    [Fact]
    public async Task DevelopmentWithoutKey_ReturnsFixedTaglishWithoutCallingOpenAI()
    {
        using var factory = new AssistantFactory();
        using var fakeMode = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["OpenAI:ApiKey"] = "" })));
        using var client = fakeMode.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", Guid.NewGuid().ToString());
        using var form = Audio();

        using var response = await client.PostAsync("/api/assistant/transcribe", form);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("May sarili akong tindahan ng damit, ako lang ang may-ari.", body.GetProperty("text").GetString());
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Theory]
    [InlineData("transcribe-long.webm", "audio/webm")]
    [InlineData("transcribe.webm", "audio/mp4")]
    public async Task InvalidOrLongRecording_Returns400BeforeOpenAI(string fixture, string contentType)
    {
        using var factory = new AssistantFactory();
        using var client = Client(factory);
        using var form = Audio(fixture, contentType);

        using var response = await client.PostAsync("/api/assistant/transcribe", form);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Theory]
    [InlineData("transcribe.webm", "audio/webm;codecs=opus")]
    [InlineData("transcribe.mp4", "audio/mp4")]
    public async Task GuestRecording_ReturnsTranscriptAndSendsConfiguredModel(string fixture, string contentType)
    {
        using var factory = new AssistantFactory();
        factory.OpenAI.Respond = () => Transcript("May tindahan ako.");
        using var configured = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["OpenAI:TranscribeModel"] = "test-transcribe" })));
        using var client = configured.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", Guid.NewGuid().ToString());
        using var form = Audio(fixture, contentType);
        using var response = await client.PostAsync("/api/assistant/transcribe", form);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("May tindahan ako.", (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("text").GetString());
        var sent = Assert.Single(factory.OpenAI.Requests);
        Assert.Equal("/v1/audio/transcriptions", sent.Request.RequestUri!.AbsolutePath);
        Assert.Equal("sk-test-secret", sent.Request.Headers.Authorization!.Parameter);
        Assert.Contains("test-transcribe", sent.Body);
        Assert.DoesNotContain("store", sent.Body); // This audio endpoint has no store parameter.
        Assert.DoesNotContain(factory.Logs, line => line.Contains("May tindahan ako.") || line.Contains("sk-test-secret"));
    }

    [Fact]
    public async Task PlainMp4Recording_ReturnsTranscript()
    {
        using var factory = new AssistantFactory();
        factory.OpenAI.Respond = () => Transcript("May tindahan ako.");
        using var client = Client(factory);
        using var form = Audio("transcribe-plain.mp4", "audio/mp4");

        using var response = await client.PostAsync("/api/assistant/transcribe", form);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("May tindahan ako.", (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("text").GetString());
        Assert.Single(factory.OpenAI.Requests);
    }

    [Theory]
    [InlineData("")]
    [InlineData("{\"text\":null}")]
    [InlineData("{\"text\":42}")]
    [InlineData("{}")]
    public async Task MalformedOpenAIResponse_Returns503(string body)
    {
        using var factory = new AssistantFactory();
        factory.OpenAI.Respond = () => new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(body) };
        using var client = Client(factory);
        using var form = Audio();
        using var response = await client.PostAsync("/api/assistant/transcribe", form);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
    }

    [Theory]
    [InlineData(401)]
    [InlineData(429)]
    [InlineData(500)]
    [InlineData(503)]
    public async Task OpenAIError_Returns503(int status)
    {
        using var factory = new AssistantFactory();
        factory.OpenAI.Respond = () => FakeOpenAI.Error((HttpStatusCode)status, "not_overloaded");
        using var client = Client(factory);
        using var form = Audio();
        using var response = await client.PostAsync("/api/assistant/transcribe", form);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Single(factory.OpenAI.Requests);
    }

    [Fact]
    public async Task Transcript_IsCutAt1000Characters()
    {
        using var factory = new AssistantFactory();
        factory.OpenAI.Respond = () => Transcript(new string('a', 1005));
        using var client = Client(factory);
        using var form = Audio();
        using var response = await client.PostAsync("/api/assistant/transcribe", form);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(new string('a', 1000), (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("text").GetString());
    }

    [Fact]
    public async Task OpenAIOverload_RetriesOnce()
    {
        using var factory = new AssistantFactory();
        var calls = 0;
        factory.OpenAI.Respond = () => ++calls == 1
            ? FakeOpenAI.Error(HttpStatusCode.ServiceUnavailable, "server_is_overloaded", "0")
            : Transcript("May tindahan ako.");
        using var client = Client(factory);
        using var form = Audio();
        using var response = await client.PostAsync("/api/assistant/transcribe", form);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(2, calls);
        Assert.All(factory.OpenAI.Requests, sent => Assert.Contains("OpusHead", sent.Body));
    }

    [Theory]
    [InlineData("empty")]
    [InlineData("too-large")]
    [InlineData("oversized-request")]
    [InlineData("invalid-bytes")]
    [InlineData("wrong-type")]
    [InlineData("wrong-field")]
    [InlineData("two-files")]
    [InlineData("no-file")]
    public async Task InvalidUpload_Returns400WithoutOpenAI(string kind)
    {
        using var factory = new AssistantFactory();
        using var client = Client(factory);
        using var form = kind switch
        {
            "empty" => Audio(bytes: []),
            "too-large" => Audio(bytes: new byte[2 * 1024 * 1024 + 1]),
            "oversized-request" => Audio(bytes: new byte[2 * 1024 * 1024 + 65537]),
            "invalid-bytes" => Audio(bytes: [1, 2, 3]),
            "wrong-type" => Audio(contentType: "audio/wav"),
            "wrong-field" => Audio(field: "audio"),
            "no-file" => new MultipartFormDataContent(),
            _ => Audio(),
        };
        if (kind == "two-files")
            form.Add(new ByteArrayContent([1]), "file", "second.webm");

        using var response = await client.PostAsync("/api/assistant/transcribe", form);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Fact]
    public async Task WithoutToken_Returns401()
    {
        using var app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder.UseEnvironment("Development"));
        using var client = app.CreateClient();
        using var form = Audio();
        using var response = await client.PostAsync("/api/assistant/transcribe", form);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task NonMultipartRequest_Returns400()
    {
        using var factory = new AssistantFactory();
        using var client = Client(factory);
        using var response = await client.PostAsJsonAsync("/api/assistant/transcribe", new { file = "invalid" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(factory.OpenAI.Requests);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task TimeoutOrNetworkError_Returns503(bool timeout)
    {
        using var factory = new AssistantFactory();
        factory.OpenAI.Respond = () => timeout
            ? throw new TaskCanceledException("timeout", new TimeoutException())
            : throw new HttpRequestException("network down");
        using var client = Client(factory);
        using var form = Audio();
        using var response = await client.PostAsync("/api/assistant/transcribe", form);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
    }

    private static HttpResponseMessage Transcript(string text) => new(HttpStatusCode.OK)
    {
        Content = JsonContent.Create(new { text }),
    };

    [Fact]
    public async Task DailyAudioBudget_BlocksOnlyCallerAndResetsAtUtcMidnight()
    {
        using var factory = new AssistantFactory();
        factory.OpenAI.Respond = () => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = JsonContent.Create(new { text = "May tindahan ako." }),
        };
        var clock = new TestClock();
        using var app = factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.AddSingleton<TimeProvider>(clock)));
        using var client = app.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", Guid.NewGuid().ToString());

        for (var i = 0; i < 10; i++)
        {
            using var form = Audio("transcribe-minute.webm");
            using var response = await client.PostAsync("/api/assistant/transcribe", form);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
        using (var form = Audio())
        using (var response = await client.PostAsync("/api/assistant/transcribe", form))
            Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
        Assert.Equal(10, factory.OpenAI.Requests.Count);

        using var other = app.CreateClient();
        other.DefaultRequestHeaders.Add("X-Test-User", Guid.NewGuid().ToString());
        using (var form = Audio())
        using (var response = await other.PostAsync("/api/assistant/transcribe", form))
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        clock.UtcNow = clock.UtcNow.AddDays(1);
        using (var form = Audio())
        using (var response = await client.PostAsync("/api/assistant/transcribe", form))
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private sealed class TestClock : TimeProvider
    {
        public DateTimeOffset UtcNow { get; set; } = new(2026, 12, 7, 23, 59, 59, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => UtcNow;
    }
}
