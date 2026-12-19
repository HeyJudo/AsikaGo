namespace AsikaGo.Api.Data.Entities;

// The user's progress on one document. Its state changes only through the methods below,
// so a document is never both prepared and not applicable (D35).
public class RequirementProgress
{
    public Guid RoadmapId { get; private set; }
    public UserRoadmap? Roadmap { get; private set; }
    public Guid RequirementId { get; private set; }
    public Requirement? Requirement { get; private set; }
    public bool IsPrepared { get; private set; }
    public string? NotApplicableReason { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }

    private RequirementProgress() { } // for EF Core

    public RequirementProgress(Guid roadmapId, Guid requirementId)
    {
        RoadmapId = roadmapId;
        RequirementId = requirementId;
    }

    public void SetPrepared(bool prepared, DateTimeOffset at)
    {
        IsPrepared = prepared;
        if (prepared) NotApplicableReason = null; // a checked document applies
        UpdatedAt = at;
    }

    // A null reason means the document applies again.
    public void SetNotApplicable(string? reason, DateTimeOffset at)
    {
        NotApplicableReason = reason;
        if (reason is not null) IsPrepared = false;
        UpdatedAt = at;
    }
}
