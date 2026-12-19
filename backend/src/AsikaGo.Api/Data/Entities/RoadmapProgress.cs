namespace AsikaGo.Api.Data.Entities;

// One step of a user's saved roadmap. Its state changes only through the methods below,
// so a completed step always has a completion time and an open step never has one.
public class RoadmapProgress
{
    public Guid Id { get; private set; }
    public Guid RoadmapId { get; private set; }
    public UserRoadmap? Roadmap { get; private set; }
    public Guid StepId { get; private set; }
    public RegistrationStep? Step { get; private set; }
    public int SortOrder { get; private set; }
    public RoadmapStepStatus Status { get; private set; }
    public DateTimeOffset? CompletedAt { get; private set; }

    private RoadmapProgress() { } // for EF Core

    public RoadmapProgress(Guid roadmapId, Guid stepId, int sortOrder)
    {
        Id = Guid.NewGuid();
        RoadmapId = roadmapId;
        StepId = stepId;
        SortOrder = sortOrder;
        Status = RoadmapStepStatus.NotStarted;
    }

    // Marking a done step done again keeps the first completion time.
    public void Complete(DateTimeOffset at)
    {
        if (Status == RoadmapStepStatus.Completed) return;
        Status = RoadmapStepStatus.Completed;
        CompletedAt = at;
    }

    public void Reopen()
    {
        Status = RoadmapStepStatus.NotStarted;
        CompletedAt = null;
    }

    // A rebuilt roadmap can reorder steps without losing their progress (D14).
    public void MoveTo(int sortOrder) => SortOrder = sortOrder;
}
