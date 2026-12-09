using System.Net;
using System.Text;
using System.Text.Json;
using AsikaGo.Api.Features.Roadmap;
using Microsoft.Extensions.Configuration;

namespace AsikaGo.Tests;

public class PhotoStorageTests
{
    private sealed class Handler : HttpMessageHandler
    {
        public List<(HttpMethod Method, string Path, string Body)> Requests { get; } = [];
        public string SignResponse { get; set; } = """{"signedURL":"/object/sign/document-photos/user/photo?token=test"}""";
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Assert.Equal("service-test", request.Headers.Authorization?.Parameter);
            Assert.Equal("service-test", Assert.Single(request.Headers.GetValues("apikey")));
            Requests.Add((request.Method, request.RequestUri!.AbsolutePath,
                request.Content is null ? "" : await request.Content.ReadAsStringAsync(ct)));
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(request.RequestUri.AbsolutePath.Contains("/sign/", StringComparison.Ordinal)
                    ? SignResponse : "{}", Encoding.UTF8, "application/json"),
            };
        }
    }

    private static PhotoStorage Storage(HttpClient http) => new(http, new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Supabase:Url"] = "https://project.example.test", ["Supabase:ServiceRoleKey"] = "service-test",
        }).Build());

    [Fact]
    public async Task PrivateStorageProtocol_UsesServiceKey_TenMinuteExpiry_AndExactDeletePath()
    {
        using var handler = new Handler();
        using var http = new HttpClient(handler);
        var storage = Storage(http);
        await storage.Upload("user/photo", "bytes"u8.ToArray(), "image/png", default);
        var signed = await storage.Sign("user/photo", default);
        await storage.Delete("user/photo", default);
        Assert.Equal("https://project.example.test/storage/v1/object/sign/document-photos/user/photo?token=test", signed);
        Assert.Equal(HttpMethod.Post, handler.Requests[0].Method);
        Assert.Equal("/storage/v1/object/document-photos/user/photo", handler.Requests[0].Path);
        using var body = JsonDocument.Parse(handler.Requests[1].Body);
        Assert.Equal(600, body.RootElement.GetProperty("expiresIn").GetInt32());
        Assert.Equal(HttpMethod.Delete, handler.Requests[2].Method);
        using var deleted = JsonDocument.Parse(handler.Requests[2].Body);
        Assert.Equal("user/photo", deleted.RootElement.GetProperty("prefixes")[0].GetString());
    }

    [Theory]
    [InlineData("[]")]
    [InlineData("{}")]
    [InlineData("{\"signedURL\":\"https://other.example.test/photo\"}")]
    public async Task UnexpectedSignedUrlResponse_FailsClosed(string response)
    {
        using var handler = new Handler { SignResponse = response };
        using var http = new HttpClient(handler);
        await Assert.ThrowsAsync<HttpRequestException>(() => Storage(http).Sign("user/photo", default));
    }

    [Fact]
    public async Task BatchSign_PostsPathsWithTenMinuteExpiry_AndMapsUrls()
    {
        using var handler = new Handler
        {
            SignResponse = """
            [
              {"error":null,"path":"user/one","signedURL":"/object/sign/document-photos/user/one?token=t1"},
              {"error":null,"path":"user/two","signedURL":"/object/sign/document-photos/user/two?token=t2"}
            ]
            """,
        };
        using var http = new HttpClient(handler);
        var urls = await Storage(http).SignMany(["user/one", "user/two"], default);

        var sent = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Post, sent.Method);
        Assert.Equal("/storage/v1/object/sign/document-photos", sent.Path);
        using var body = JsonDocument.Parse(sent.Body);
        Assert.Equal(600, body.RootElement.GetProperty("expiresIn").GetInt32());
        Assert.Equal(["user/one", "user/two"], body.RootElement.GetProperty("paths").EnumerateArray().Select(p => p.GetString()!).ToArray());
        Assert.Equal("https://project.example.test/storage/v1/object/sign/document-photos/user/one?token=t1", urls["user/one"]);
        Assert.Equal("https://project.example.test/storage/v1/object/sign/document-photos/user/two?token=t2", urls["user/two"]);
    }

    [Theory]
    [InlineData("{}")]
    [InlineData("""[{"error":"Object not found","path":"user/one","signedURL":null}]""")]
    [InlineData("""[{"error":null,"path":"user/one","signedURL":null}]""")]
    [InlineData("""[{"error":null,"path":"user/one","signedURL":"https://other.example.test/photo"}]""")]
    [InlineData("""[{"error":null,"path":"user/one","signedURL":"/object/sign/document-photos/user/one?token=t1"}]""")]
    public async Task BatchSign_InvalidOrErrorResponse_FailsClosed(string response)
    {
        using var handler = new Handler { SignResponse = response };
        using var http = new HttpClient(handler);
        await Assert.ThrowsAsync<HttpRequestException>(() => Storage(http).SignMany(["user/one", "user/two"], default));
    }
}
