using System.Globalization;
using System.Text;
using AsikaGo.Api.Data;
using AsikaGo.Api.Features.Roadmap;
using Microsoft.EntityFrameworkCore;

namespace AsikaGo.Api.Features.Assistant;

public sealed record RoadmapPromptContext(string Roadmap, string Progress, string? CurrentStep)
{
    public string Text => CurrentStep is null
        ? $"{Roadmap}\n\n{Progress}"
        : $"{Roadmap}\n\n{Progress}\n\n{CurrentStep}";

    // A missing profile returns null. An invalid current step raises ArgumentOutOfRangeException.
    public static async Task<RoadmapPromptContext?> LoadAsync(
        AppDbContext db, Guid userId, int? stepNumber, CancellationToken ct)
    {
        var roadmap = await RoadmapData.LoadRoadmap(db, userId, ct);
        if (roadmap is null) return null;

        return await BuildAsync(db, roadmap, stepNumber, ct);
    }

    internal static async Task<RoadmapPromptContext> BuildAsync(
        AppDbContext db, RoadmapData.LoadedRoadmap roadmap, int? stepNumber, CancellationToken ct)
    {
        var stepIds = roadmap.Steps.Select(s => s.Step.Id).ToArray();
        var offices = await RoadmapData.LoadOffices(db, stepIds, roadmap.Profile.CityId, ct);
        var prepared = RoadmapData.GetPreparedRequirementIds(roadmap);
        var steps = stepIds.Select((id, index) =>
            RoadmapData.BuildStepDetail(roadmap, index + 1, prepared, offices[id])).ToList();

        var context = Build(steps, stepNumber);
        if (!stepIds.Intersect(BirSteps).Any()) return context;

        // D37. This citation applies to either BIR route, without creating a checklist item.
        var rule = await db.SourceReferences.AsNoTracking().SingleOrDefaultAsync(
            source => source.Id == OnlineSellerRule, ct);
        if (RoadmapData.ToSource(rule) is not { } citation) return context;
        return context with
        {
            Roadmap = $"{context.Roadmap}\nOnline seller rule: {citation.Name} {citation.Url} (checked {citation.DateVerified:yyyy-MM-dd})",
        };
    }

    private static readonly Guid OnlineSellerRule = new("33333333-3333-3333-3333-000000000013");
    private static readonly Guid[] BirSteps =
    [
        new("44444444-4444-4444-4444-00000000010a"),
        new("44444444-4444-4444-4444-00000000010b"),
    ];

    public static RoadmapPromptContext Build(IReadOnlyList<StepDetailResponse> steps, int? stepNumber = null)
    {
        var roadmap = new StringBuilder("Roadmap");
        var progress = new StringBuilder("Progress");
        string? currentStep = null;

        foreach (var step in steps.OrderBy(s => s.Number))
        {
            var number = step.Number.ToString(CultureInfo.InvariantCulture);
            var label = $"Step {number}: {step.Name}";
            roadmap.Append('\n').Append(label);
            AppendField(roadmap, "Agency", step.Agency);
            AppendField(roadmap, "Condition", step.ConditionNote);

            foreach (var action in step.Actions)
            {
                // The legacy occupancy estimate has no verified Pasig turnaround.
                AppendField(roadmap, "Action", action == "Get your certificate. It can take 3 to 7 working days."
                    ? "Get your certificate. Confirm timing with BFP Pasig." : action);
            }

            foreach (var requirement in step.Requirements)
            {
                AppendField(roadmap, "Requirement", requirement.Name);
                AppendField(roadmap, "  Details", VerifiedDetails(requirement));
                AppendField(roadmap, "  Official form PDF", requirement.FormUrl);
                AppendField(roadmap, "  Applies to", requirement.AppliesTo);
            }

            foreach (var office in step.Offices)
            {
                AppendField(roadmap, "Office", $"{office.Name} ({office.Access}, {(office.IsVerified ? "verified" : "unverified")})");
                AppendField(roadmap, "  Address", office.Address);
                AppendField(roadmap, "  Website", office.Website);
                AppendField(roadmap, "  Hours", office.Hours);
                AppendField(roadmap, "  Phone", office.Phone);
                AppendField(roadmap, "  Email", office.Email);
                AppendField(roadmap, "  Map", office.MapsUrl);
            }

            progress.Append('\n').Append(label).Append(" — ").Append(step.Status);
            var checkedDocuments = step.Requirements.Where(r => r.IsPrepared).Select(r => r.Name).ToArray();
            AppendField(progress, "Checked documents", checkedDocuments.Length == 0 ? "None" : string.Join(", ", checkedDocuments));

            if (step.Number == stepNumber)
                currentStep = $"Current step\n{label}";
        }

        if (stepNumber.HasValue && currentStep is null)
            throw new ArgumentOutOfRangeException(nameof(stepNumber), stepNumber, "The step is not in the roadmap.");

        return new RoadmapPromptContext(roadmap.ToString(), progress.ToString(), currentStep);
    }

    // The local estimates and conflicting fire rates must not enter the provider request.
    // Leave the checklist and other teams' source rows intact.
    private static string? VerifiedDetails(RequirementResponse requirement) => requirement.Id.ToString() switch
    {
        "55555555-5555-5555-5555-000000002005" or
        "55555555-5555-5555-5555-000000002006" => "Amount and wait unverified. Confirm at your barangay hall.",
        "55555555-5555-5555-5555-000000004001" => requirement.Description?.Replace(
            "15% of all fees charged by the city. The lowest fee is ₱500. If the city's fees are zero, this fee is zero.",
            "Confirm the occupancy fee with BFP Pasig."),
        "55555555-5555-5555-5555-000000008007" => requirement.Description?.Replace(
            "The fee is 10% of the regulatory fees on your Tax Order of Payment.",
            "Confirm the business permit inspection fee with BFP Pasig."),
        _ => requirement.Description,
    };

    private static void AppendField(StringBuilder section, string label, string? value)
    {
        if (!string.IsNullOrWhiteSpace(value))
            section.Append('\n').Append(label).Append(": ").Append(value);
    }
}
