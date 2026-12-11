using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using AsikaGo.Api.Features.Roadmap;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace AsikaGo.Tests;

public class PhotoFactory : AssistantFactory
{
    public FakePhotoStorage Storage { get; } = new();
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IPhotoStorage>();
            services.AddSingleton<IPhotoStorage>(Storage);
        });
    }
}

public sealed class FakePhotoStorage : IPhotoStorage
{
    public Dictionary<string, byte[]> Files { get; } = [];
    public bool FailSign { get; set; }
    public bool FailDelete { get; set; }
    public Func<string, Task>? OnDelete { get; set; }
    public int SignManyCalls { get; private set; }
    public Task Upload(string path, byte[] bytes, string contentType, CancellationToken ct)
    {
        Files.Add(path, bytes);
        return Task.CompletedTask;
    }
    public Task<string> Sign(string path, CancellationToken ct) => FailSign
        ? throw new HttpRequestException("Storage unavailable")
        : Task.FromResult($"https://storage.example.test/{path}?expires=600");
    public Task<IReadOnlyDictionary<string, string>> SignMany(IReadOnlyList<string> paths, CancellationToken ct)
    {
        SignManyCalls++;
        if (FailSign) throw new HttpRequestException("Storage unavailable");
        return Task.FromResult<IReadOnlyDictionary<string, string>>(
            paths.ToDictionary(p => p, p => $"https://storage.example.test/{p}?expires=600"));
    }
    public async Task Delete(string path, CancellationToken ct)
    {
        if (FailDelete) throw new HttpRequestException("Storage unavailable");
        if (OnDelete is not null) await OnDelete(path);
        Files.Remove(path);
    }
}

public class DocumentPhotoTests
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };
    private static readonly byte[] Png = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH3sAAAAASUVORK5CYII=");

    // A real PNG header padded to size, so only the size limit can reject it.
    private static byte[] PngOfSize(int size) => [.. Png, .. new byte[size - Png.Length]];

    private static HttpClient Client(PhotoFactory factory, Guid user, bool google = true)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", user.ToString());
        if (google) client.DefaultRequestHeaders.Add("X-Test-Google", "true");
        return client;
    }

    private static async Task<(Guid User, Guid Requirement)> Seed(PhotoFactory factory, bool allowsPhoto = true)
    {
        var user = Guid.NewGuid();
        using var client = Client(factory, user);
        await client.GetAsync("/api/me");
        var step = Guid.NewGuid();
        var requirement = Guid.NewGuid();
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.RegistrationSteps.Add(new RegistrationStep { Id = step, Name = "Photo step", Agency = "DTI", Description = "Test", Actions = "Bring ID" });
        db.Requirements.Add(new Requirement { Id = requirement, StepId = step, Name = "Photo test ID", AllowsPhoto = allowsPhoto });
        db.RoadmapRules.AddRange(
            new RoadmapRule { Id = Guid.NewGuid(), StepId = step, SortOrder = 1, Effect = RoadmapRuleEffect.Include },
            new RoadmapRule { Id = Guid.NewGuid(), StepId = step, RequirementId = requirement, SortOrder = 1, Effect = RoadmapRuleEffect.Include });
        await db.SaveChangesAsync();
        var response = await client.PutAsJsonAsync("/api/business-profile", new
        {
            businessType = "Sole Proprietorship", categoryId = db.BusinessCategories.First().Id, registrationStatus = "Planning",
        });
        response.EnsureSuccessStatusCode();
        return (user, requirement);
    }

    private static MultipartFormDataContent Photo(byte[]? bytes = null, string fileName = "untrusted.txt", string contentType = "application/octet-stream")
    {
        var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes ?? Png);
        // Filename and claimed type are deliberately wrong: bytes determine the stored type.
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        form.Add(file, "file", fileName);
        return form;
    }

    [Fact]
    public async Task Upload_ListInBothResponses_Delete_LeavesCheckmarkUnchanged()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var client = Client(factory, user);
        using var form = Photo();
        var upload = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
        Assert.Equal(HttpStatusCode.Created, upload.StatusCode);
        var photo = (await upload.Content.ReadFromJsonAsync<PhotoResponse>())!;
        Assert.Equal("image/png", photo.ContentType);
        Assert.StartsWith($"{user}/", Assert.Single(factory.Storage.Files).Key);
        var documents = (await client.GetFromJsonAsync<DocumentsResponse>("/api/roadmap/documents", JsonOptions))!;
        var row = documents.Steps.SelectMany(s => s.Requirements).Single(r => r.Id == requirement);
        Assert.False(row.IsPrepared);
        Assert.Equal(photo.Id, Assert.Single(row.Photos).Id);
        var step = documents.Steps.Single(s => s.Requirements.Any(r => r.Id == requirement));
        var detail = (await client.GetFromJsonAsync<StepDetailResponse>($"/api/roadmap/steps/{step.Number}", JsonOptions))!;
        Assert.Equal(photo.Id, Assert.Single(detail.Requirements.Single(r => r.Id == requirement).Photos).Id);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/roadmap/documents/photos/{photo.Id}")).StatusCode);
        Assert.Empty(factory.Storage.Files);
        using var scope = factory.Services.CreateScope();
        Assert.Empty(scope.ServiceProvider.GetRequiredService<AppDbContext>().DocumentPhotos);
    }

    [Theory]
    [InlineData(true, HttpStatusCode.Created)]
    [InlineData(false, HttpStatusCode.BadRequest)]
    public async Task OnlyDocumentsThatAllowPhotos_AcceptUploads_AndBothResponsesSayWhich(bool allowsPhoto, HttpStatusCode expected)
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory, allowsPhoto);
        using var client = Client(factory, user);

        var documents = (await client.GetFromJsonAsync<DocumentsResponse>("/api/roadmap/documents", JsonOptions))!;
        var step = documents.Steps.Single(s => s.Requirements.Any(r => r.Id == requirement));
        Assert.Equal(allowsPhoto, step.Requirements.Single(r => r.Id == requirement).AllowsPhoto);
        var detail = (await client.GetFromJsonAsync<StepDetailResponse>($"/api/roadmap/steps/{step.Number}", JsonOptions))!;
        Assert.Equal(allowsPhoto, detail.Requirements.Single(r => r.Id == requirement).AllowsPhoto);

        using var form = Photo();
        var upload = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
        Assert.Equal(expected, upload.StatusCode);
        Assert.Equal(allowsPhoto ? 1 : 0, factory.Storage.Files.Count);
        if (!allowsPhoto) Assert.Contains("This item doesn't need a photo.", (await upload.Content.ReadFromJsonAsync<JsonElement>()).ToString());
    }

    [Fact]
    public async Task GuestAndForeignRequirement_AreRejectedBeforeStorage()
    {
        using var factory = new PhotoFactory();
        using var guest = Client(factory, Guid.NewGuid(), false);
        using var form = Photo();
        Assert.Equal(HttpStatusCode.Forbidden, (await guest.PostAsync($"/api/roadmap/documents/{Guid.NewGuid()}/photos", form)).StatusCode);
        var (user, _) = await Seed(factory);
        using var client = Client(factory, user);
        using var other = Photo();
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsync($"/api/roadmap/documents/{Guid.NewGuid()}/photos", other)).StatusCode);
        Assert.Empty(factory.Storage.Files);
    }

    [Fact]
    public async Task PermanentEmailAccountWithoutGoogle_IsRejected()
    {
        using var factory = new PhotoFactory();
        using var client = Client(factory, Guid.NewGuid());
        client.DefaultRequestHeaders.Add("X-Test-Provider", "email");
        using var form = Photo();
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsync($"/api/roadmap/documents/{Guid.NewGuid()}/photos", form)).StatusCode);
        Assert.Empty(factory.Storage.Files);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task WrongContentOrOversize_Returns400(bool oversize)
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var client = Client(factory, user);
        using var form = Photo(oversize ? PngOfSize(5 * 1024 * 1024 + 1) : "this is not an image"u8.ToArray());
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form)).StatusCode);
        Assert.Empty(factory.Storage.Files);
    }

    [Fact]
    public async Task ExactlyFiveMegabytes_IsAccepted()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var client = Client(factory, user);
        using var form = Photo(PngOfSize(5 * 1024 * 1024));
        Assert.Equal(HttpStatusCode.Created, (await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form)).StatusCode);
    }

    [Fact]
    public async Task JpegWithTrailingBytes_AndValidWebp_Upload_WhileFakeJpgReturns400()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var client = Client(factory, user);

        byte[] jpegWithTrailing = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9, 0x01, 0x02, 0x03];
        using (var form = Photo(jpegWithTrailing, "phone.jpg", "image/jpeg"))
        {
            var response = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var photo = (await response.Content.ReadFromJsonAsync<PhotoResponse>())!;
            Assert.Equal("image/jpeg", photo.ContentType);
        }

        byte[] webp = [(byte)'R', (byte)'I', (byte)'F', (byte)'F', 18, 0, 0, 0, (byte)'W', (byte)'E', (byte)'B', (byte)'P', (byte)'V', (byte)'P', (byte)'8', (byte)'L', 6, 0, 0, 0, 0x2f, 0x00, 0x00, 0x00, 0x10, 0x07];
        using (var form = Photo(webp, "scan.webp", "image/webp"))
        {
            var response = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var photo = (await response.Content.ReadFromJsonAsync<PhotoResponse>())!;
            Assert.Equal("image/webp", photo.ContentType);
        }

        using (var form = Photo("not actually a jpeg image"u8.ToArray(), "spoofed.jpg", "image/jpeg"))
        {
            var response = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        Assert.Equal(2, factory.Storage.Files.Count);
    }

    [Fact]
    public async Task SixthPhoto_Returns400_ButOtherDocumentsAndUsersKeepTheirOwnLimit()
    {
        using var factory = new PhotoFactory();
        var (otherUser, requirement) = await Seed(factory);
        // The second user's roadmap has both seeded documents.
        var (user, otherRequirement) = await Seed(factory);
        using var client = Client(factory, user);
        for (var i = 0; i < 6; i++)
        {
            using var form = Photo();
            var response = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
            Assert.Equal(i < 5 ? HttpStatusCode.Created : HttpStatusCode.BadRequest, response.StatusCode);
        }
        Assert.Equal(5, factory.Storage.Files.Count);

        using var otherDocument = Photo();
        Assert.Equal(HttpStatusCode.Created, (await client.PostAsync($"/api/roadmap/documents/{otherRequirement}/photos", otherDocument)).StatusCode);
        using var other = Client(factory, otherUser);
        using var otherUsersPhoto = Photo();
        Assert.Equal(HttpStatusCode.Created, (await other.PostAsync($"/api/roadmap/documents/{requirement}/photos", otherUsersPhoto)).StatusCode);
    }

    [Fact]
    public async Task ForeignDelete_Returns404_GuestDelete_Returns403_AndStorageFailureKeepsRowForRetry()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var client = Client(factory, user);
        using var form = Photo();
        var upload = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
        var photo = (await upload.Content.ReadFromJsonAsync<PhotoResponse>())!;
        using var foreign = Client(factory, Guid.NewGuid());
        Assert.Equal(HttpStatusCode.NotFound, (await foreign.DeleteAsync($"/api/roadmap/documents/photos/{photo.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await foreign.GetAsync("/api/roadmap/documents")).StatusCode);
        // Same user id, so only the Google check can reject it.
        using var guest = Client(factory, user, false);
        Assert.Equal(HttpStatusCode.Forbidden, (await guest.DeleteAsync($"/api/roadmap/documents/photos/{photo.Id}")).StatusCode);
        factory.Storage.FailDelete = true;
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await client.DeleteAsync($"/api/roadmap/documents/photos/{photo.Id}")).StatusCode);
        using var scope = factory.Services.CreateScope();
        Assert.Single(scope.ServiceProvider.GetRequiredService<AppDbContext>().DocumentPhotos);
        Assert.Single(factory.Storage.Files);
    }

    [Fact]
    public async Task SigningFailure_CleansUploadedFileAndDoesNotInsertRow()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        factory.Storage.FailSign = true;
        using var client = Client(factory, user);
        using var form = Photo();
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form)).StatusCode);
        Assert.Empty(factory.Storage.Files);
        using var scope = factory.Services.CreateScope();
        Assert.Empty(scope.ServiceProvider.GetRequiredService<AppDbContext>().DocumentPhotos);
    }

    [Fact]
    public async Task AnotherRoadmapWithTheSameRequirement_DoesNotReceiveOwnersPhotos()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var owner = Client(factory, user);
        using var form = Photo();
        Assert.Equal(HttpStatusCode.Created, (await owner.PostAsync($"/api/roadmap/documents/{requirement}/photos", form)).StatusCode);
        var (otherUser, _) = await Seed(factory);
        using var other = Client(factory, otherUser);
        var documents = (await other.GetFromJsonAsync<DocumentsResponse>("/api/roadmap/documents", JsonOptions))!;
        var step = documents.Steps.Single(s => s.Requirements.Any(r => r.Id == requirement));
        Assert.Empty(step.Requirements.Single(r => r.Id == requirement).Photos);
        var detail = (await other.GetFromJsonAsync<StepDetailResponse>($"/api/roadmap/steps/{step.Number}", JsonOptions))!;
        Assert.Empty(detail.Requirements.Single(r => r.Id == requirement).Photos);
    }

    [Fact]
    public async Task ListingDocuments_SkipsBatchSignWhenEmpty_AndSignsMultiplePhotosInOneCall()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var client = Client(factory, user);

        await client.GetFromJsonAsync<DocumentsResponse>("/api/roadmap/documents", JsonOptions);
        Assert.Equal(0, factory.Storage.SignManyCalls);

        for (var i = 0; i < 2; i++)
        {
            using var form = Photo();
            Assert.Equal(HttpStatusCode.Created, (await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form)).StatusCode);
        }

        var documents = (await client.GetFromJsonAsync<DocumentsResponse>("/api/roadmap/documents", JsonOptions))!;
        Assert.Equal(2, documents.Steps.SelectMany(s => s.Requirements).Single(r => r.Id == requirement).Photos.Count);
        Assert.Equal(1, factory.Storage.SignManyCalls);
    }

    [Fact]
    public async Task ConcurrentDelete_ReturnsNoContent()
    {
        using var factory = new PhotoFactory();
        var (user, requirement) = await Seed(factory);
        using var client = Client(factory, user);
        using var form = Photo();
        var upload = await client.PostAsync($"/api/roadmap/documents/{requirement}/photos", form);
        var photo = (await upload.Content.ReadFromJsonAsync<PhotoResponse>())!;
        factory.Storage.OnDelete = async _ =>
        {
            using var scope = factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var existing = await db.DocumentPhotos.FindAsync(photo.Id);
            if (existing is not null)
            {
                db.DocumentPhotos.Remove(existing);
                await db.SaveChangesAsync();
            }
        };

        var response = await client.DeleteAsync($"/api/roadmap/documents/photos/{photo.Id}");
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }
}
