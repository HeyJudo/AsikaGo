using AsikaGo.Api.Data.Entities;

namespace AsikaGo.Api.Features.Roadmap;

public sealed record RoadmapResponse(
    Guid RoadmapId,
    DateTimeOffset CreatedAt,
    string BusinessType,
    string CategoryName,
    string CityName,
    RegistrationStatus RegistrationStatus,
    IReadOnlyList<RoadmapStepResponse> Steps,
    int CompletedSteps,
    int ProgressPercent,
    int? NextStepNumber);

public sealed record RoadmapStepResponse(
    int Number,
    Guid StepId,
    string Name,
    string Agency,
    string? ConditionNote,
    int RequirementCount,
    RoadmapStepStatus Status,
    int PreparedCount);

public sealed record StepDetailResponse(
    int Number,
    int TotalSteps,
    Guid StepId,
    string Name,
    string Agency,
    string Description,
    IReadOnlyList<string> Actions,
    string? ConditionNote,
    IReadOnlyList<RequirementResponse> Requirements,
    IReadOnlyList<OfficeResponse> Offices,
    int? PreviousNumber,
    int? NextNumber,
    RoadmapStepStatus Status,
    DateTimeOffset? CompletedAt);

public sealed record OfficeResponse(
    string Name,
    OfficeAccess Access,
    string? Address,
    string? Website,
    string? Hours,
    string? Phone,
    string? Email,
    string? MapsUrl,
    bool IsVerified);

public sealed record RequirementResponse(
    Guid Id,
    string Name,
    string? Description,
    string? AppliesTo,
    SourceResponse? Source,
    bool IsPrepared,
    bool AllowsPhoto)
{
    public IReadOnlyList<PhotoResponse> Photos { get; init; } = [];

    // Release 1 (D49): the same physical document can be listed in several steps.
    public string? SharedDocumentKey { get; init; }
    public IReadOnlyList<int> AlsoNeededInSteps { get; init; } = [];

    // Several supporting documents cite the same PDF. Only the form itself is downloadable.
    public string? FormUrl => Id.ToString() switch
    {
        "55555555-5555-5555-5555-000000005002" => OfficialPdf("assets.pasigcity.gov.ph"),
        "55555555-5555-5555-5555-00000010a001" or
        "55555555-5555-5555-5555-00000010b001" => OfficialPdf("bir-cdn.bir.gov.ph"),
        _ => null,
    };

    private string? OfficialPdf(string host) =>
        Uri.TryCreate(Source?.Url, UriKind.Absolute, out var url) && url.Scheme == Uri.UriSchemeHttps &&
        url.Host == host && url.IsDefaultPort && url.UserInfo.Length == 0 &&
        url.AbsolutePath.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase) ? Source!.Url : null;

    // D35
    public bool MayNotApply { get; init; }
    public string? NotApplicableReason { get; init; }
}

public sealed record SourceResponse(
    string Name,
    string Url,
    DateOnly DateVerified);

public sealed record UpdateStepStatusRequest(bool? Completed);

public sealed record UpdateRequirementRequest(bool? IsPrepared);

// D35: a reason marks the document as not applying; null makes it apply again.
public sealed record UpdateNotApplicableRequest(string? Reason);

public sealed record DocumentsResponse(
    int TotalCount,
    int PreparedCount,
    IReadOnlyList<DocumentStepResponse> Steps);

public sealed record DocumentStepResponse(
    int Number,
    string Name,
    RoadmapStepStatus Status,
    IReadOnlyList<RequirementResponse> Requirements);
