namespace AsikaGo.Api.Data.Entities;

public sealed class DocumentPhoto
{
    public Guid Id { get; set; }
    public Guid RoadmapId { get; set; }
    public Guid RequirementId { get; set; }
    public required string StoragePath { get; set; }
    public required string ContentType { get; set; }
    public long SizeBytes { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
