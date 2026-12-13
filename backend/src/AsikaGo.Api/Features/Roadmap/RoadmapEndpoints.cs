using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using static AsikaGo.Api.Features.Roadmap.RoadmapData;

namespace AsikaGo.Api.Features.Roadmap;

public static class RoadmapEndpoints
{
    public static IEndpointRouteBuilder MapRoadmapEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/roadmap");

        group.MapGet("/", GetRoadmap).ProducesProblem(StatusCodes.Status404NotFound);
        group.MapGet("/steps/{number:int}", GetStep).ProducesProblem(StatusCodes.Status404NotFound).ProducesProblem(503);
        group.MapPut("/steps/{number:int}/status", UpdateStepStatus)
             .Produces(StatusCodes.Status204NoContent)
             .ProducesValidationProblem()
             .ProducesProblem(StatusCodes.Status401Unauthorized)
             .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPut("/requirements/{requirementId:guid}", UpdateRequirement)
             .Produces(StatusCodes.Status204NoContent)
             .ProducesValidationProblem()
             .ProducesProblem(StatusCodes.Status401Unauthorized)
             .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPut("/requirements/{requirementId:guid}/not-applicable", UpdateNotApplicable)
             .Produces(StatusCodes.Status204NoContent)
             .ProducesValidationProblem()
             .ProducesProblem(StatusCodes.Status401Unauthorized)
             .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapGet("/documents", GetDocuments)
             .Produces<DocumentsResponse>(StatusCodes.Status200OK)
             .ProducesProblem(503)
             .ProducesProblem(StatusCodes.Status401Unauthorized)
             .ProducesProblem(StatusCodes.Status404NotFound);

        return app;
    }

    private static async Task<Results<Ok<RoadmapResponse>, UnauthorizedHttpResult, ProblemHttpResult>> GetRoadmap(
        HttpContext http, AppDbContext db, CancellationToken ct)
    {
        var userId = GetUserId(http);
        if (userId is null) return TypedResults.Unauthorized();

        var roadmap = await LoadRoadmap(db, userId.Value, ct);
        if (roadmap is null) return NoProfile();

        return TypedResults.Ok(BuildRoadmapResponse(roadmap));
    }

    private static RoadmapResponse BuildRoadmapResponse(LoadedRoadmap roadmap)
    {
        var profile = roadmap.Profile;
        var totalSteps = roadmap.Steps.Count;

        var preparedReqIds = GetPreparedRequirementIds(roadmap);
        var notApplicableReasons = GetNotApplicableReasons(roadmap);
        var categoryName = profile.Category!.Name;

        var steps = roadmap.Steps
            .Select((s, i) =>
            {
                var (preparedCount, requirementCount) = CountDocuments(
                    s.Requirements.Select(r => ToRequirementResponse(r, categoryName, preparedReqIds, notApplicableReasons)));
                return new RoadmapStepResponse(
                    i + 1,
                    s.Step.Id,
                    s.Step.Name,
                    s.Step.Agency,
                    s.Step.ConditionNote,
                    requirementCount,
                    StepStatus(s.Progress, preparedCount),
                    preparedCount);
            })
            .ToList();

        int completedSteps = roadmap.Steps.Count(s => s.Progress.Status == RoadmapStepStatus.Completed);
        int progressPercent = totalSteps > 0 ? (completedSteps * 100) / totalSteps : 0;

        int? nextStepNumber = null;
        for (int i = 0; i < roadmap.Steps.Count; i++)
        {
            if (roadmap.Steps[i].Progress.Status != RoadmapStepStatus.Completed)
            {
                nextStepNumber = i + 1;
                break;
            }
        }

        return new RoadmapResponse(
            roadmap.Id,
            roadmap.CreatedAt,
            profile.BusinessType,
            profile.Category!.Name,
            profile.City!.Name,
            profile.RegistrationStatus,
            steps,
            completedSteps,
            progressPercent,
            nextStepNumber);
    }

    private static async Task<Results<Ok<StepDetailResponse>, UnauthorizedHttpResult, ProblemHttpResult>> GetStep(
        HttpContext http, AppDbContext db, IPhotoStorage storage, int number, CancellationToken ct)
    {
        var userId = GetUserId(http);
        if (userId is null) return TypedResults.Unauthorized();

        var roadmap = await LoadRoadmap(db, userId.Value, ct);
        if (roadmap is null) return NoProfile();

        var total = roadmap.Steps.Count;
        if (number < 1 || number > total)
            return TypedResults.Problem(statusCode: StatusCodes.Status404NotFound, detail: $"Step {number} is not in your roadmap.");

        var stepId = roadmap.Steps[number - 1].Step.Id;
        var offices = await LoadOffices(db, [stepId], roadmap.Profile.CityId, ct);
        var detail = BuildStepDetail(roadmap, number, GetPreparedRequirementIds(roadmap), offices[stepId]);
        try
        {
            return TypedResults.Ok(detail with { Requirements = await DocumentPhotoEndpoints.WithPhotos(db, storage, roadmap.Id, detail.Requirements, ct) });
        }
        catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException or System.Text.Json.JsonException)
        {
            return TypedResults.Problem(statusCode: 503, detail: "Photos could not be loaded. Please try again.");
        }
    }

    private static async Task<Results<NoContent, UnauthorizedHttpResult, ProblemHttpResult, ValidationProblem>> UpdateStepStatus(
        HttpContext http, AppDbContext db, int number, UpdateStepStatusRequest request, CancellationToken ct)
    {
        var userId = GetUserId(http);
        if (userId is null) return TypedResults.Unauthorized();

        if (request?.Completed is null)
        {
            Dictionary<string, string[]> errors = new() { { "completed", ["The completed field is required."] } };
            return TypedResults.ValidationProblem(errors);
        }

        var roadmap = await LoadRoadmap(db, userId.Value, ct);
        if (roadmap is null) return NoProfile();

        if (number < 1 || number > roadmap.Steps.Count)
            return TypedResults.Problem(statusCode: StatusCodes.Status404NotFound, detail: $"Step {number} is not in your roadmap.");

        var progress = await db.RoadmapProgress.SingleAsync(p => p.Id == roadmap.Steps[number - 1].Progress.Id, ct);

        if (request.Completed.Value)
        {
            // Marking a done step done again keeps the first completion time.
            if (progress.Status != RoadmapStepStatus.Completed)
            {
                progress.Status = RoadmapStepStatus.Completed;
                progress.CompletedAt = DateTimeOffset.UtcNow;
            }
        }
        else
        {
            progress.Status = RoadmapStepStatus.NotStarted;
            progress.CompletedAt = null;
        }

        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, UnauthorizedHttpResult, ProblemHttpResult, ValidationProblem>> UpdateRequirement(
        HttpContext http, AppDbContext db, Guid requirementId, UpdateRequirementRequest request, CancellationToken ct)
    {
        var userId = GetUserId(http);
        if (userId is null) return TypedResults.Unauthorized();

        if (request?.IsPrepared is null)
        {
            Dictionary<string, string[]> errors = new() { { "isPrepared", ["The isPrepared field is required."] } };
            return TypedResults.ValidationProblem(errors);
        }

        var roadmap = await LoadRoadmap(db, userId.Value, ct);
        if (roadmap is null) return NoProfile();

        var exists = roadmap.Steps.SelectMany(s => s.Requirements).Any(r => r.Requirement.Id == requirementId);
        if (!exists)
            return TypedResults.Problem(statusCode: StatusCodes.Status404NotFound, detail: $"Requirement {requirementId} is not in your roadmap.");

        await SaveRequirementProgress(db, roadmap.Id, requirementId, rp =>
        {
            rp.IsPrepared = request.IsPrepared.Value;
            if (rp.IsPrepared) rp.NotApplicableReason = null; // D35: a checked document applies.
        }, ct);
        return TypedResults.NoContent();
    }

    // D35: a reason marks a conditional document as not applying and unchecks it. Null makes it apply again.
    private static async Task<Results<NoContent, UnauthorizedHttpResult, ProblemHttpResult, ValidationProblem>> UpdateNotApplicable(
        HttpContext http, AppDbContext db, Guid requirementId, UpdateNotApplicableRequest request, CancellationToken ct)
    {
        var userId = GetUserId(http);
        if (userId is null) return TypedResults.Unauthorized();

        var reason = request?.Reason?.Trim();
        if (reason is { Length: 0 })
            return Invalid("reason", "Say why this document doesn't apply, or send null to make it apply again.");
        if (reason is { Length: > AppDbContext.NotApplicableReasonMaxLength })
            return Invalid("reason", $"The reason can be at most {AppDbContext.NotApplicableReasonMaxLength} characters.");

        var roadmap = await LoadRoadmap(db, userId.Value, ct);
        if (roadmap is null) return NoProfile();

        var requirement = roadmap.Steps.SelectMany(s => s.Requirements).Select(r => r.Requirement)
            .FirstOrDefault(r => r.Id == requirementId);
        if (requirement is null)
            return TypedResults.Problem(statusCode: StatusCodes.Status404NotFound, detail: $"Requirement {requirementId} is not in your roadmap.");
        if (!requirement.MayNotApply)
            return Invalid("requirementId", "This document always applies, so it can't be marked as not applying.");

        await SaveRequirementProgress(db, roadmap.Id, requirementId, rp =>
        {
            rp.NotApplicableReason = reason;
            if (reason is not null) rp.IsPrepared = false;
        }, ct);
        return TypedResults.NoContent();
    }

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { { field, [message] } });

    private static async Task SaveRequirementProgress(
        AppDbContext db, Guid roadmapId, Guid requirementId, Action<RequirementProgress> apply, CancellationToken ct)
    {
        var reqProgress = await db.RequirementProgress
            .FirstOrDefaultAsync(rp => rp.RoadmapId == roadmapId && rp.RequirementId == requirementId, ct);

        if (reqProgress is null)
        {
            var created = new RequirementProgress { RoadmapId = roadmapId, RequirementId = requirementId };
            apply(created);
            created.UpdatedAt = DateTimeOffset.UtcNow;
            db.RequirementProgress.Add(created);

            try
            {
                await db.SaveChangesAsync(ct);
                return;
            }
            catch (DbUpdateException)
            {
                // A parallel first save for this document saved its row first (PK roadmap_id + requirement_id). Update that one.
                db.ChangeTracker.Clear();
                reqProgress = await db.RequirementProgress
                    .FirstOrDefaultAsync(rp => rp.RoadmapId == roadmapId && rp.RequirementId == requirementId, ct);
                if (reqProgress is null) throw;
            }
        }

        apply(reqProgress);
        reqProgress.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    private static async Task<Results<Ok<DocumentsResponse>, UnauthorizedHttpResult, ProblemHttpResult>> GetDocuments(
        HttpContext http, AppDbContext db, IPhotoStorage storage, CancellationToken ct)
    {
        var userId = GetUserId(http);
        if (userId is null) return TypedResults.Unauthorized();

        var roadmap = await LoadRoadmap(db, userId.Value, ct);
        if (roadmap is null) return NoProfile();

        var categoryName = roadmap.Profile.Category!.Name;
        var preparedReqIds = GetPreparedRequirementIds(roadmap);
        var notApplicableReasons = GetNotApplicableReasons(roadmap);

        var stepResponses = roadmap.Steps.Select((s, i) =>
        {
            var reqs = s.Requirements
                .Select(r => ToRequirementResponse(r, categoryName, preparedReqIds, notApplicableReasons)).ToList();

            return new DocumentStepResponse(
                i + 1,
                s.Step.Name,
                StepStatus(s.Progress, reqs.Count(r => r.IsPrepared)),
                reqs);
        }).ToList();

        var (preparedCount, totalCount) = CountDocuments(stepResponses.SelectMany(s => s.Requirements));

        try
        {
            var withPhotos = await DocumentPhotoEndpoints.WithPhotos(db, storage, roadmap.Id,
                stepResponses.SelectMany(s => s.Requirements).ToList(), ct);
            var byId = withPhotos.DistinctBy(r => r.Id).ToDictionary(r => r.Id);
            stepResponses = stepResponses.Select(s => s with { Requirements = s.Requirements.Select(r => byId[r.Id]).ToList() }).ToList();
        }
        catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException or System.Text.Json.JsonException)
        {
            return TypedResults.Problem(statusCode: 503, detail: "Photos could not be loaded. Please try again.");
        }

        return TypedResults.Ok(new DocumentsResponse(totalCount, preparedCount, stepResponses));
    }

    private static ProblemHttpResult NoProfile() =>
        TypedResults.Problem(statusCode: StatusCodes.Status404NotFound, detail: "You have no business profile yet.");

    private static Guid? GetUserId(HttpContext http)
    {
        var sub = http.User?.FindFirst("sub")?.Value;
        if (Guid.TryParse(sub, out var id)) return id;
        var authUid = http.User?.FindFirst("auth.uid")?.Value;
        if (Guid.TryParse(authUid, out var uid)) return uid;
        return null;
    }
}
