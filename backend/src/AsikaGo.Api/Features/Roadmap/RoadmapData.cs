using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AsikaGo.Api.Features.Roadmap;

internal static class RoadmapData
{
    // The step list is the saved snapshot (D14). Requirements come from the current rules.
    internal sealed record LoadedRoadmap(
        Guid Id,
        DateTimeOffset CreatedAt,
        BusinessProfile Profile,
        IReadOnlyList<(RegistrationStep Step, IReadOnlyList<EngineRequirementResult> Requirements, RoadmapProgress Progress)> Steps,
        IReadOnlyList<RequirementProgress> RequirementProgress);

    internal static async Task<LoadedRoadmap?> LoadRoadmap(AppDbContext db, Guid userId, CancellationToken ct)
    {
        var profile = await db.BusinessProfiles.AsNoTracking()
            .Include(b => b.Category)
            .Include(b => b.City)
            .FirstOrDefaultAsync(b => b.UserId == userId, ct);
        if (profile is null) return null;

        var engine = new RoadmapEngine();
        var rules = await db.RoadmapRules.AsNoTracking().ToListAsync(ct);
        var requirements = await db.Requirements.AsNoTracking().Include(r => r.Source).ToListAsync(ct);

        var roadmap = await FindRoadmap(db, profile.Id, ct);
        if (roadmap is null)
        {
            var generated = engine.GenerateRoadmap(
                profile.BusinessType, profile.CategoryId, profile.CityId,
                rules, await db.RegistrationSteps.AsNoTracking().ToListAsync(ct), requirements);
            roadmap = await SaveRoadmap(db, profile.Id, generated, ct);
        }

        var savedProgress = await db.RoadmapProgress.AsNoTracking()
            .Include(p => p.Step)
            .Where(p => p.RoadmapId == roadmap.Id)
            .OrderBy(p => p.SortOrder).ThenBy(p => p.StepId)
            .ToListAsync(ct);

        var reqProgress = await db.RequirementProgress.AsNoTracking()
            .Where(p => p.RoadmapId == roadmap.Id)
            .ToListAsync(ct);

        var steps = savedProgress
            .Select(p => (
                p.Step!,
                engine.GetStepRequirements(p.StepId, profile.BusinessType, profile.CategoryId, profile.CityId, rules, requirements),
                p
            ))
            .ToList();

        return new LoadedRoadmap(roadmap.Id, roadmap.CreatedAt, profile, steps, reqProgress);
    }

    // D17: only NotStarted and Completed are stored. A step that is not done but has a checked document is InProgress.
    internal static RoadmapStepStatus StepStatus(RoadmapProgress progress, int preparedCount) =>
        progress.Status != RoadmapStepStatus.Completed && preparedCount > 0 ? RoadmapStepStatus.InProgress : progress.Status;

    // D15 / D28: "If your business..." items count toward total only when checked; ready counts all checked items.
    // D35: an item the user marked as not applying counts in neither.
    internal static bool IsSomeBusinessesRequirement(string name) =>
        name.StartsWith("If your business", StringComparison.Ordinal);

    internal static (int Ready, int Total) CountDocuments(IEnumerable<(string Name, bool IsPrepared, bool NotApplicable)> requirements)
    {
        int standardTotal = 0;
        int standardReady = 0;
        int checkedSomeBusinesses = 0;

        foreach (var (name, isPrepared, notApplicable) in requirements)
        {
            if (notApplicable) continue;
            if (IsSomeBusinessesRequirement(name))
            {
                if (isPrepared) checkedSomeBusinesses++;
            }
            else
            {
                standardTotal++;
                if (isPrepared) standardReady++;
            }
        }

        return (standardReady + checkedSomeBusinesses, standardTotal + checkedSomeBusinesses);
    }

    private static Task<UserRoadmap?> FindRoadmap(AppDbContext db, Guid businessId, CancellationToken ct) =>
        db.UserRoadmaps.AsNoTracking().FirstOrDefaultAsync(r => r.BusinessId == businessId, ct);

    private static async Task<UserRoadmap> SaveRoadmap(AppDbContext db, Guid businessId, RoadmapEngineResult engine, CancellationToken ct)
    {
        var roadmap = new UserRoadmap { Id = Guid.NewGuid(), BusinessId = businessId, CreatedAt = DateTimeOffset.UtcNow };
        db.UserRoadmaps.Add(roadmap);
        db.RoadmapProgress.AddRange(engine.Steps.Select(s => new RoadmapProgress(roadmap.Id, s.Step.Id, s.SortOrder)));

        try
        {
            await db.SaveChangesAsync(ct); // one SaveChanges = one transaction
            return roadmap;
        }
        catch (DbUpdateException)
        {
            // A parallel first call saved this business's roadmap first (unique business_id). Use that one.
            db.ChangeTracker.Clear();
            var winner = await FindRoadmap(db, businessId, ct);
            if (winner is null) throw;
            return winner;
        }
    }

    internal static async Task<ILookup<Guid, OfficeResponse>> LoadOffices(
        AppDbContext db, Guid[] stepIds, Guid cityId, CancellationToken ct)
    {
        var offices = await db.Offices.AsNoTracking()
            .Where(o => stepIds.Contains(o.StepId) && (o.CityId == null || o.CityId == cityId))
            .OrderBy(o => o.SortOrder).ThenBy(o => o.Id)
            .Select(o => new
            {
                o.StepId,
                Office = new OfficeResponse(o.Name, o.Access, o.Address, o.Website, o.Hours,
                    o.Phone, o.Email, o.MapsUrl, o.IsVerified)
            })
            .ToListAsync(ct);

        return offices.ToLookup(o => o.StepId, o => o.Office);
    }

    internal static HashSet<Guid> GetPreparedRequirementIds(LoadedRoadmap roadmap)
    {
        var currentRequirements = roadmap.Steps.SelectMany(s => s.Requirements).Select(r => r.Requirement).ToList();
        var currentIds = currentRequirements.Select(r => r.Id).ToHashSet();
        var notApplicableIds = roadmap.RequirementProgress
            .Where(rp => rp.NotApplicableReason != null)
            .Select(rp => rp.RequirementId)
            .ToHashSet();

        var prepared = roadmap.RequirementProgress
            .Where(rp => rp.IsPrepared && currentIds.Contains(rp.RequirementId))
            .Select(rp => rp.RequirementId)
            .ToHashSet();

        // Release 1 (D49): pre-Release-1 accounts may have a shared document ready in only one step.
        // Readiness in any step counts for every step that shares the document, unless that copy was marked not applicable (D35).
        var preparedSharedKeys = prepared
            .Select(SharedDocuments.KeyOf)
            .OfType<string>()
            .ToHashSet();

        if (preparedSharedKeys.Count > 0)
        {
            foreach (var req in currentRequirements)
            {
                if (SharedDocuments.KeyOf(req.Id) is { } key &&
                    preparedSharedKeys.Contains(key) &&
                    !(req.MayNotApply && notApplicableIds.Contains(req.Id)))
                {
                    prepared.Add(req.Id);
                }
            }
        }

        return prepared;
    }

    // D35. Whether the requirement may still be skipped is checked in ToRequirementResponse (D19: current rules win).
    internal static Dictionary<Guid, string> GetNotApplicableReasons(LoadedRoadmap roadmap) =>
        roadmap.RequirementProgress.Where(rp => rp.NotApplicableReason != null)
            .ToDictionary(rp => rp.RequirementId, rp => rp.NotApplicableReason!);

    internal static RequirementResponse ToRequirementResponse(
        EngineRequirementResult r, string categoryName,
        IReadOnlySet<Guid> preparedRequirementIds, IReadOnlyDictionary<Guid, string> notApplicableReasons,
        int stepNumber = 0, ILookup<string, int>? stepsByKey = null) =>
        new(
            r.Requirement.Id,
            r.Requirement.Name,
            r.Requirement.Description,
            r.AppliesToCategoryId is null ? null : categoryName,
            ToSource(r.Requirement.Source),
            preparedRequirementIds.Contains(r.Requirement.Id),
            r.Requirement.AllowsPhoto)
        {
            MayNotApply = r.Requirement.MayNotApply,
            NotApplicableReason = r.Requirement.MayNotApply ? notApplicableReasons.GetValueOrDefault(r.Requirement.Id) : null,
            SharedDocumentKey = SharedDocuments.KeyOf(r.Requirement.Id),
            AlsoNeededInSteps = AlsoNeededIn(r.Requirement.Id, stepNumber, stepsByKey),
        };

    // Step numbers in this roadmap by shared document key.
    internal static ILookup<string, int> StepsBySharedKey(LoadedRoadmap roadmap) =>
        roadmap.Steps
            .SelectMany((s, i) => s.Requirements
                .Select(r => SharedDocuments.KeyOf(r.Requirement.Id))
                .OfType<string>()
                .Distinct()
                .Select(key => (key, step: i + 1)))
            .ToLookup(x => x.key, x => x.step);

    private static IReadOnlyList<int> AlsoNeededIn(Guid requirementId, int stepNumber, ILookup<string, int>? stepsByKey) =>
        SharedDocuments.KeyOf(requirementId) is { } key && stepsByKey is not null
            ? stepsByKey[key].Where(n => n != stepNumber).Order().ToList()
            : [];

    internal static (int Ready, int Total) CountDocuments(IEnumerable<RequirementResponse> requirements) =>
        CountDocuments(requirements.Select(r => (r.Name, r.IsPrepared, r.NotApplicableReason != null)));

    internal static StepDetailResponse BuildStepDetail(
        LoadedRoadmap roadmap, int number, IReadOnlySet<Guid> preparedRequirementIds,
        IEnumerable<OfficeResponse> offices)
    {
        var (step, requirements, progress) = roadmap.Steps[number - 1];
        var total = roadmap.Steps.Count;
        var categoryName = roadmap.Profile.Category!.Name;
        var notApplicableReasons = GetNotApplicableReasons(roadmap);
        var stepsByKey = StepsBySharedKey(roadmap);
        var requirementResponses = requirements
            .Select(r => ToRequirementResponse(r, categoryName, preparedRequirementIds, notApplicableReasons, number, stepsByKey)).ToList();

        return new StepDetailResponse(
            number,
            total,
            step.Id,
            step.Name,
            step.Agency,
            step.Description,
            step.Actions.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries),
            step.ConditionNote,
            requirementResponses,
            offices.ToList(),
            number == 1 ? null : number - 1,
            number == total ? null : number + 1,
            StepStatus(progress, requirementResponses.Count(r => r.IsPrepared)),
            progress.CompletedAt);
    }

    // ponytail: a source with no date_verified is sent as no source, because the UI line reads "checked <date>".
    // Every seeded source has a date. Make dateVerified nullable in the contract if undated sources ever appear.
    internal static SourceResponse? ToSource(SourceReference? source) =>
        source?.DateVerified is { } date ? new SourceResponse(source.Name, source.Url, date) : null;
}
