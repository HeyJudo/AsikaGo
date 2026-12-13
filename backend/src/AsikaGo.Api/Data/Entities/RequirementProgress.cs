namespace AsikaGo.Api.Data.Entities;

public class RequirementProgress
{
    public Guid RoadmapId { get; set; }
    public UserRoadmap? Roadmap { get; set; }
    public Guid RequirementId { get; set; }
    public Requirement? Requirement { get; set; }
    public bool IsPrepared { get; set; }
    // D35: set when the user says this document does not apply to them. Never set together with IsPrepared.
    public string? NotApplicableReason { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
