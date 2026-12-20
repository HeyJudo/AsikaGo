using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using AsikaGo.Api.Features.Roadmap;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace AsikaGo.Tests;

public class SharedDocumentTests : IClassFixture<SharedDocumentTests.Factory>
{
    private static readonly Guid FoodId = new("22222222-2222-2222-2222-222222222201");
    private static readonly Guid StepA = new("88888888-0000-0000-0000-0000000000a1");
    private static readonly Guid StepB = new("88888888-0000-0000-0000-0000000000a2");
    private static readonly Guid StepC = new("88888888-0000-0000-0000-0000000000a3");

    // Real seed IDs, because the shared map keys on them.
    private static readonly Guid IdInA = new("55555555-5555-5555-5555-00000001a002");
    private static readonly Guid IdInB = new("55555555-5555-5555-5555-000000005001");
    private static readonly Guid IdInC = new("55555555-5555-5555-5555-00000010a002");
    private static readonly Guid UnmappedInB = new("88888888-0000-0000-0000-0000000000b1");
    private static readonly Guid OwnersIdsInC = new("55555555-5555-5555-5555-00000001b005");

    private static readonly JsonSerializerOptions JsonOptions =
        new() { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter() } };

    public sealed class Factory : CustomWebApplicationFactory
    {
        protected override string DatabaseName => "SharedDocumentTestsDb";
    }

    private readonly Factory _factory;

    public SharedDocumentTests(Factory factory)
    {
        _factory = factory;
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (db.RegistrationSteps.Any(s => s.Id == StepA)) return;

        db.RegistrationSteps.AddRange(
            new RegistrationStep { Id = StepA, Name = "Shared A", Agency = "A", Description = "A.", Actions = "Go." },
            new RegistrationStep { Id = StepB, Name = "Shared B", Agency = "B", Description = "B.", Actions = "Go." },
            new RegistrationStep { Id = StepC, Name = "Shared C", Agency = "C", Description = "C.", Actions = "Go." });
        db.Requirements.AddRange(
            new Requirement { Id = IdInA, StepId = StepA, Name = "One valid government ID" },
            new Requirement { Id = IdInB, StepId = StepB, Name = "Valid government ID", MayNotApply = true },
            new Requirement { Id = UnmappedInB, StepId = StepB, Name = "Unmapped paper" },
            new Requirement { Id = IdInC, StepId = StepC, Name = "Valid government ID" },
            new Requirement { Id = OwnersIdsInC, StepId = StepC, Name = "Valid IDs and TIN of every owner" });
        db.RoadmapRules.AddRange(
            Rule(StepA, 100), Rule(StepB, 101), Rule(StepC, 102, "Sole Proprietorship"),
            Rule(StepA, 1, requirementId: IdInA), Rule(StepB, 1, requirementId: IdInB),
            Rule(StepB, 2, requirementId: UnmappedInB), Rule(StepC, 1, requirementId: IdInC),
            Rule(StepC, 2, requirementId: OwnersIdsInC));
        db.SaveChanges();
    }

    private static RoadmapRule Rule(Guid stepId, int sortOrder, string? businessType = null, Guid? requirementId = null) =>
        new() { Id = Guid.NewGuid(), StepId = stepId, SortOrder = sortOrder, BusinessType = businessType, RequirementId = requirementId, Effect = RoadmapRuleEffect.Include };

    private async Task<HttpClient> SignedIn(string businessType)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", Guid.NewGuid().ToString());
        var json = $"{{\"businessType\":\"{businessType}\",\"categoryId\":\"{FoodId}\",\"registrationStatus\":\"Started\"}}";
        var response = await client.PutAsync("/api/business-profile", new StringContent(json, Encoding.UTF8, "application/json"));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    private static async Task<DocumentsResponse> Documents(HttpClient client) =>
        JsonSerializer.Deserialize<DocumentsResponse>(await client.GetStringAsync("/api/roadmap/documents"), JsonOptions)!;

    private static RequirementResponse Find(DocumentsResponse docs, Guid id) =>
        docs.Steps.SelectMany(s => s.Requirements).Single(r => r.Id == id);

    private static int NumberOf(RoadmapResponse roadmap, Guid stepId) => roadmap.Steps.Single(s => s.StepId == stepId).Number;

    private static Task<HttpResponseMessage> Prepare(HttpClient client, Guid id, bool prepared) =>
        client.PutAsJsonAsync($"/api/roadmap/requirements/{id}", new { isPrepared = prepared });

    [Fact]
    public async Task MarkingSharedDocumentReady_MarksItInEveryStep()
    {
        using var client = await SignedIn("Sole Proprietorship");
        Assert.Equal(HttpStatusCode.NoContent, (await Prepare(client, IdInB, true)).StatusCode);

        var docs = await Documents(client);
        Assert.All(new[] { IdInA, IdInB, IdInC }, id => Assert.True(Find(docs, id).IsPrepared));
        Assert.False(Find(docs, UnmappedInB).IsPrepared);
        Assert.False(Find(docs, OwnersIdsInC).IsPrepared);
    }

    [Fact]
    public async Task MarkingSharedDocumentNotReady_ClearsItEverywhere()
    {
        using var client = await SignedIn("Sole Proprietorship");
        await Prepare(client, IdInA, true);
        Assert.Equal(HttpStatusCode.NoContent, (await Prepare(client, IdInC, false)).StatusCode);

        var docs = await Documents(client);
        Assert.All(new[] { IdInA, IdInB, IdInC }, id => Assert.False(Find(docs, id).IsPrepared));
    }

    [Fact]
    public async Task RequirementWithoutKey_ChangesOnlyItself()
    {
        using var client = await SignedIn("Sole Proprietorship");
        await Prepare(client, UnmappedInB, true);

        var docs = await Documents(client);
        Assert.True(Find(docs, UnmappedInB).IsPrepared);
        Assert.Null(Find(docs, UnmappedInB).SharedDocumentKey);
        Assert.Empty(Find(docs, UnmappedInB).AlsoNeededInSteps);
        Assert.All(new[] { IdInA, IdInB, IdInC, OwnersIdsInC }, id => Assert.False(Find(docs, id).IsPrepared));
    }

    [Fact]
    public async Task AlsoNeededInSteps_ListsOtherStepsAscending_AndSkipsStepsNotInRoadmap()
    {
        using var sole = await SignedIn("Sole Proprietorship");
        var soleRoadmap = JsonSerializer.Deserialize<RoadmapResponse>(await sole.GetStringAsync("/api/roadmap"), JsonOptions)!;
        var (a, b, c) = (NumberOf(soleRoadmap, StepA), NumberOf(soleRoadmap, StepB), NumberOf(soleRoadmap, StepC));

        var docs = await Documents(sole);
        Assert.Equal("valid-government-id", Find(docs, IdInB).SharedDocumentKey);
        Assert.Equal(new[] { a, c }.Order(), Find(docs, IdInB).AlsoNeededInSteps);
        Assert.Equal(new[] { b, c }.Order(), Find(docs, IdInA).AlsoNeededInSteps);

        var detail = JsonSerializer.Deserialize<StepDetailResponse>(await sole.GetStringAsync($"/api/roadmap/steps/{c}"), JsonOptions)!;
        Assert.Equal(new[] { a, b }.Order(), detail.Requirements.Single(r => r.Id == IdInC).AlsoNeededInSteps);
        Assert.Empty(detail.Requirements.Single(r => r.Id == OwnersIdsInC).AlsoNeededInSteps);

        using var corp = await SignedIn("Corporation");
        var corpDocs = await Documents(corp);
        Assert.DoesNotContain(corpDocs.Steps.SelectMany(s => s.Requirements), r => r.Id == IdInC);
        var corpRoadmap = JsonSerializer.Deserialize<RoadmapResponse>(await corp.GetStringAsync("/api/roadmap"), JsonOptions)!;
        Assert.Equal(new[] { NumberOf(corpRoadmap, StepB) }, Find(corpDocs, IdInA).AlsoNeededInSteps);
    }

    [Fact]
    public async Task NotApplicable_DoesNotSyncOtherSteps()
    {
        using var client = await SignedIn("Sole Proprietorship");
        await Prepare(client, IdInA, true);

        var response = await client.PutAsJsonAsync($"/api/roadmap/requirements/{IdInB}/not-applicable", new { reason = "Using a passport instead" });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var docs = await Documents(client);
        Assert.False(Find(docs, IdInB).IsPrepared);
        Assert.Equal("Using a passport instead", Find(docs, IdInB).NotApplicableReason);
        Assert.True(Find(docs, IdInA).IsPrepared);
        Assert.True(Find(docs, IdInC).IsPrepared);
        Assert.Null(Find(docs, IdInA).NotApplicableReason);
    }

    [Fact]
    public async Task PreRelease1SharedDocumentReadyInOneStep_ShowsReadyInEverySharingStep()
    {
        using var client = await SignedIn("Sole Proprietorship");
        var initialRoadmap = JsonSerializer.Deserialize<RoadmapResponse>(await client.GetStringAsync("/api/roadmap"), JsonOptions)!;
        var (a, b, c) = (NumberOf(initialRoadmap, StepA), NumberOf(initialRoadmap, StepB), NumberOf(initialRoadmap, StepC));

        // Simulate pre-Release-1 progress: only Step A's copy is marked prepared, Step B has an unchecked row, Step C has no row.
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var now = DateTimeOffset.UtcNow;
            var preparedInA = new RequirementProgress(initialRoadmap.RoadmapId, IdInA);
            preparedInA.SetPrepared(true, now);
            var uncheckedInB = new RequirementProgress(initialRoadmap.RoadmapId, IdInB);
            uncheckedInB.SetPrepared(false, now);
            db.RequirementProgress.AddRange(preparedInA, uncheckedInB);
            await db.SaveChangesAsync();
        }

        var docs = await Documents(client);
        Assert.All(new[] { IdInA, IdInB, IdInC }, id => Assert.True(Find(docs, id).IsPrepared));
        Assert.False(Find(docs, UnmappedInB).IsPrepared);
        Assert.False(Find(docs, OwnersIdsInC).IsPrepared);

        var roadmap = JsonSerializer.Deserialize<RoadmapResponse>(await client.GetStringAsync("/api/roadmap"), JsonOptions)!;
        foreach (var stepNumber in new[] { a, b, c })
        {
            var step = roadmap.Steps.Single(s => s.Number == stepNumber);
            Assert.Equal(1, step.PreparedCount);
            Assert.Equal(RoadmapStepStatus.InProgress, step.Status);

            var detail = JsonSerializer.Deserialize<StepDetailResponse>(await client.GetStringAsync($"/api/roadmap/steps/{stepNumber}"), JsonOptions)!;
            Assert.Equal(RoadmapStepStatus.InProgress, detail.Status);
            Assert.Single(detail.Requirements, r => r.SharedDocumentKey == SharedDocuments.ValidGovernmentId && r.IsPrepared);
        }

        // Unchecking from another sharing step still clears every copy.
        Assert.Equal(HttpStatusCode.NoContent, (await Prepare(client, IdInB, false)).StatusCode);
        var clearedDocs = await Documents(client);
        Assert.All(new[] { IdInA, IdInB, IdInC }, id => Assert.False(Find(clearedDocs, id).IsPrepared));
    }
}
