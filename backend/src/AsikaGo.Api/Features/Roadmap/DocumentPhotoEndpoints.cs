using System.Buffers.Binary;
using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using AsikaGo.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.OpenApi;
using static AsikaGo.Api.Features.Roadmap.RoadmapData;

namespace AsikaGo.Api.Features.Roadmap;

public static class DocumentPhotoEndpoints
{
    private const int MaxBytes = 5 * 1024 * 1024;

    public static IEndpointRouteBuilder MapDocumentPhotoEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/roadmap/documents/{requirementId:guid}/photos", Upload)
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
            .Produces<PhotoResponse>(StatusCodes.Status201Created)
            .ProducesProblem(400).ProducesProblem(403).ProducesProblem(404).ProducesProblem(503);
        app.MapDelete("/roadmap/documents/photos/{id:guid}", Delete)
            .Produces(204).ProducesProblem(403).ProducesProblem(404).ProducesProblem(503);
        return app;
    }

    private static IResult Error(int status, string detail) => Results.Problem(statusCode: status, detail: detail);

    private static async Task<IResult> Upload(HttpContext http, AppDbContext db, IPhotoStorage storage,
        Guid requirementId, CancellationToken ct)
    {
        if (!http.User.IsGoogleUser()) return Error(403, "Sign in with Google to save photos.");
        if (!Guid.TryParse(http.User.FindFirst("sub")?.Value, out var userId)) return Results.Unauthorized();
        var roadmap = await LoadRoadmap(db, userId, ct);
        var requirement = roadmap?.Steps.SelectMany(s => s.Requirements)
            .FirstOrDefault(r => r.Requirement.Id == requirementId)?.Requirement;
        if (roadmap is null || requirement is null) return Error(404, "This document is not in your roadmap.");
        if (!requirement.AllowsPhoto) return Error(400, "This item doesn't need a photo.");

        if (!http.Request.HasFormContentType || http.Request.ContentLength > MaxBytes + 65536)
            return Error(400, "Choose one JPEG, PNG or WebP photo, up to 5 MB.");
        byte[] bytes;
        try
        {
            var form = await http.Request.ReadFormAsync(new Microsoft.AspNetCore.Http.Features.FormOptions
            {
                MultipartBodyLengthLimit = MaxBytes + 65536,
                ValueLengthLimit = 1024,
            }, ct);
            var file = form.Files.GetFile("file");
            if (form.Files.Count != 1 || file is null || file.Length is < 12 or > MaxBytes)
                return Error(400, "Choose one JPEG, PNG or WebP photo, up to 5 MB.");
            using var buffer = new MemoryStream();
            await file.CopyToAsync(buffer, ct);
            bytes = buffer.ToArray();
        }
        catch (Exception ex) when (ex is InvalidDataException or BadHttpRequestException)
        {
            return Error(400, "Choose one JPEG, PNG or WebP photo, up to 5 MB.");
        }
        var contentType = DetectType(bytes);
        if (contentType is null) return Error(400, "Choose a JPEG, PNG or WebP photo.");

        // Lock the saved roadmap across count + insert, including uploads on different API instances.
        await using var transaction = await LockRoadmap(db, roadmap.Id, ct);
        if (await db.DocumentPhotos.CountAsync(p => p.RoadmapId == roadmap.Id && p.RequirementId == requirementId, ct) >= 5)
            return Error(400, "You can save up to 5 photos per document.");
        var photo = new DocumentPhoto
        {
            Id = Guid.NewGuid(), RoadmapId = roadmap.Id, RequirementId = requirementId,
            StoragePath = "", ContentType = contentType, SizeBytes = bytes.Length, CreatedAt = DateTimeOffset.UtcNow,
        };
        photo.StoragePath = $"{userId}/{photo.Id}";
        var committing = false;
        try
        {
            await storage.Upload(photo.StoragePath, bytes, contentType, ct);
            var url = await storage.Sign(photo.StoragePath, ct);
            db.DocumentPhotos.Add(photo);
            await db.SaveChangesAsync(ct);
            if (transaction is not null)
            {
                committing = true;
                await transaction.CommitAsync(ct);
            }
            return Results.Created($"/api/roadmap/documents/photos/{photo.Id}", ToResponse(photo, url));
        }
        catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException or DbUpdateException or System.Data.Common.DbException or System.Text.Json.JsonException)
        {
            if (committing)
            {
                // An interrupted commit may have succeeded. Preserve the file until its outcome is known.
                http.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("DocumentPhotos")
                    .LogError("Photo {PhotoId} has an uncertain commit outcome; storage reconciliation is needed.", photo.Id);
                return Error(503, "The save could not be confirmed. Refresh your documents before trying again.");
            }
            // Upload may have succeeded before a timeout. Delete the unique path even when its outcome is unknown.
            using var cleanup = new CancellationTokenSource(TimeSpan.FromSeconds(15));
            try { await storage.Delete(photo.StoragePath, cleanup.Token); }
            catch (Exception cleanupError) when (cleanupError is HttpRequestException or OperationCanceledException)
            {
                http.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("DocumentPhotos")
                    .LogError("Photo upload cleanup failed for photo {PhotoId}; storage reconciliation is needed.", photo.Id);
            }
            return Error(503, "Photos could not be saved. Please try again.");
        }
    }

    internal static string? DetectType(ReadOnlySpan<byte> bytes)
    {
        if (bytes.Length >= 12 && bytes[0] == 0xff && bytes[1] == 0xd8 && bytes[2] == 0xff)
            return "image/jpeg";
        if (bytes.Length >= 33 && bytes[..8].SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })
            && bytes.Slice(12, 4).SequenceEqual("IHDR"u8)) return "image/png";
        if (bytes.Length >= 20 && bytes[..4].SequenceEqual("RIFF"u8) && bytes.Slice(8, 4).SequenceEqual("WEBP"u8)
            && BinaryPrimitives.ReadUInt32LittleEndian(bytes.Slice(4, 4)) == bytes.Length - 8
            && (bytes.Slice(12, 4).SequenceEqual("VP8 "u8) || bytes.Slice(12, 4).SequenceEqual("VP8L"u8)
                || bytes.Slice(12, 4).SequenceEqual("VP8X"u8))) return "image/webp";
        return null;
    }

    private static async Task<IDbContextTransaction?> LockRoadmap(AppDbContext db, Guid id, CancellationToken ct)
    {
        if (!db.Database.IsRelational()) return null;
        var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            await db.Database.ExecuteSqlInterpolatedAsync($"SELECT id FROM user_roadmaps WHERE id = {id} FOR UPDATE", ct);
            return transaction;
        }
        catch { await transaction.DisposeAsync(); throw; }
    }

    private static async Task<IResult> Delete(HttpContext http, AppDbContext db, IPhotoStorage storage, Guid id, CancellationToken ct)
    {
        if (!http.User.IsGoogleUser()) return Error(403, "Sign in with Google to save photos.");
        if (!Guid.TryParse(http.User.FindFirst("sub")?.Value, out var userId)) return Results.Unauthorized();
        var photo = await db.DocumentPhotos.SingleOrDefaultAsync(p => p.Id == id && db.UserRoadmaps.Any(r =>
            r.Id == p.RoadmapId && db.BusinessProfiles.Any(b => b.Id == r.BusinessId && b.UserId == userId)), ct);
        if (photo is null) return Error(404, "Photo not found.");
        try
        {
            // Keep the row if Storage fails, so deleting can be retried.
            await storage.Delete(photo.StoragePath, ct);
            db.DocumentPhotos.Remove(photo);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Results.NoContent();
        }
        catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException)
        {
            return Error(503, "The photo could not be deleted. Please try again.");
        }
    }

    internal static PhotoResponse ToResponse(DocumentPhoto photo, string url) =>
        new(photo.Id, url, photo.ContentType, photo.SizeBytes, photo.CreatedAt);

    internal static async Task<IReadOnlyList<RequirementResponse>> WithPhotos(
        AppDbContext db, IPhotoStorage storage, Guid roadmapId, IReadOnlyList<RequirementResponse> requirements, CancellationToken ct)
    {
        var ids = requirements.Select(r => r.Id).ToArray();
        var photos = await db.DocumentPhotos.AsNoTracking().Where(p => p.RoadmapId == roadmapId && ids.Contains(p.RequirementId))
            .OrderBy(p => p.CreatedAt).ThenBy(p => p.Id).ToListAsync(ct);
        if (photos.Count == 0) return requirements;
        var urls = await storage.SignMany(photos.Select(p => p.StoragePath).ToArray(), ct);
        var byRequirement = photos.ToLookup(p => p.RequirementId, p => ToResponse(p, urls[p.StoragePath]));
        return requirements.Select(r => r with { Photos = byRequirement[r.Id].ToList() }).ToList();
    }
}

public sealed record PhotoResponse(Guid Id, string Url, string ContentType, long SizeBytes, DateTimeOffset CreatedAt);
