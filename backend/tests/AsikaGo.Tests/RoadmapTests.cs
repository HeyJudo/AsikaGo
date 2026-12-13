using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using AsikaGo.Api.Features.Assistant;
using AsikaGo.Api.Features.Roadmap;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace AsikaGo.Tests;

public class RoadmapTests : IClassFixture<CustomWebApplicationFactory>
{
    private static readonly Guid FoodId = new("22222222-2222-2222-2222-222222222201");
    private static readonly Guid RetailId = new("22222222-2222-2222-2222-222222222202");
    private static readonly Guid ServicesId = new("22222222-2222-2222-2222-222222222203");

    private static readonly Guid SourceId = new("77777777-0000-0000-0000-000000000001");
    private static readonly Guid DtiId = new("77777777-0000-0000-0000-0000000000a1");
    private static readonly Guid SecId = new("77777777-0000-0000-0000-0000000000a2");
    private static readonly Guid BarangayId = new("77777777-0000-0000-0000-0000000000a3");
    private static readonly Guid FireId = new("77777777-0000-0000-0000-0000000000a4");
    private static readonly Guid ValidIdReq = new("77777777-0000-0000-0000-0000000000b1");
    private static readonly Guid SanitaryReq = new("77777777-0000-0000-0000-0000000000b2");
    private static readonly Guid RetailReq = new("77777777-0000-0000-0000-0000000000b3");
    private static readonly Guid PartnershipId = new("77777777-0000-0000-0000-0000000000a5");
    private static readonly Guid PartnershipDeedReq = new("77777777-0000-0000-0000-0000000000b4");
    private static readonly Guid TravelAgencyReq = new("77777777-0000-0000-0000-0000000000b5");
    private static readonly Guid RetailStepId = new("77777777-0000-0000-0000-0000000000a6");

    private static readonly JsonSerializerOptions JsonOptions =
        new() { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter() } };

    private readonly CustomWebApplicationFactory _factory;

    public RoadmapTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        SeedKnowledgeBase();
    }

    // Small hand-written knowledge base. Expected results in the tests are read from this, not from the engine.
    private void SeedKnowledgeBase()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (db.RegistrationSteps.Any(s => s.Id == DtiId)) return;

        db.SourceReferences.Add(new SourceReference { Id = SourceId, Name = "Test Charter", Url = "https://example.test/charter", DateVerified = new DateOnly(2026, 10, 5) });
        db.RegistrationSteps.AddRange(
            new RegistrationStep { Id = DtiId, Name = "DTI", Agency = "DTI", Description = "DTI step.", Actions = "Register online." },
            new RegistrationStep { Id = SecId, Name = "SEC", Agency = "SEC", Description = "SEC step.", Actions = "Register on eSPARC." },
            new RegistrationStep { Id = BarangayId, Name = "Barangay", Agency = "Barangay hall", Description = "Barangay step.", Actions = "Go to the barangay hall.\r\nPay the fee." },
            new RegistrationStep { Id = PartnershipId, Name = "Partnership", Agency = "SEC", Description = "Partnership step.", Actions = "Register the partnership." },
            new RegistrationStep { Id = FireId, Name = "Fire", Agency = "BFP", Description = "Fire step.", Actions = "Ask for an inspection.", ConditionNote = "Only if your place is newly built or renovated" },
            new RegistrationStep { Id = RetailStepId, Name = "Retail", Agency = "City hall", Description = "Retail-only step.", Actions = "Register as a retailer." });
        db.Requirements.AddRange(
            new Requirement { Id = ValidIdReq, StepId = BarangayId, Name = "Valid ID", Description = "Any government ID.", SourceId = SourceId },
            new Requirement { Id = SanitaryReq, StepId = BarangayId, Name = "Sanitary permit" },
            new Requirement { Id = RetailReq, StepId = BarangayId, Name = "Retail permit", MayNotApply = true },
            new Requirement { Id = PartnershipDeedReq, StepId = PartnershipId, Name = "Partnership deed" },
            new Requirement { Id = TravelAgencyReq, StepId = BarangayId, Name = "If your business is a travel agency: DOT accreditation" });
        db.RoadmapRules.AddRange(
            Rule(DtiId, sortOrder: 1, businessType: "Sole Proprietorship"),
            Rule(SecId, sortOrder: 1, businessType: "Corporation"),
            Rule(BarangayId, sortOrder: 2),
            Rule(FireId, sortOrder: 3),
            Rule(RetailStepId, sortOrder: 4, categoryId: RetailId),
            Rule(BarangayId, sortOrder: 1, requirementId: ValidIdReq),
            Rule(BarangayId, sortOrder: 2, requirementId: SanitaryReq, categoryId: FoodId),
            Rule(BarangayId, sortOrder: 3, requirementId: RetailReq, categoryId: RetailId),
            Rule(BarangayId, sortOrder: 4, requirementId: TravelAgencyReq, categoryId: ServicesId),
            Rule(PartnershipId, sortOrder: 1, businessType: "Partnership"),
            Rule(PartnershipId, sortOrder: 1, requirementId: PartnershipDeedReq));
        db.SaveChanges();
    }

    private static RoadmapRule Rule(Guid stepId, int sortOrder, string? businessType = null, Guid? requirementId = null, Guid? categoryId = null) =>
        new() { Id = Guid.NewGuid(), StepId = stepId, SortOrder = sortOrder, BusinessType = businessType, RequirementId = requirementId, CategoryId = categoryId, Effect = RoadmapRuleEffect.Include };

    private HttpClient Client(Guid user)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", user.ToString());
        return client;
    }

    private async Task<Guid> UserWithProfile(string businessType = "Corporation")
    {
        var user = Guid.NewGuid();
        using var client = Client(user);
        var json = $"{{\"businessType\":\"{businessType}\",\"categoryId\":\"{FoodId}\",\"registrationStatus\":\"Started\"}}";
        var response = await client.PutAsync("/api/business-profile", new StringContent(json, Encoding.UTF8, "application/json"));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return user;
    }

    private int SavedRoadmapCount(Guid user)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return db.UserRoadmaps.Count(r => db.BusinessProfiles.Any(b => b.Id == r.BusinessId && b.UserId == user));
    }

    private static async Task<T> Read<T>(HttpResponseMessage r) =>
        JsonSerializer.Deserialize<T>(await r.Content.ReadAsStringAsync(), JsonOptions)!;

    [Theory]
    [InlineData("/api/roadmap")]
    [InlineData("/api/roadmap/steps/1")]
    public async Task Roadmap_NoBusinessProfile_Returns404Problem(string url)
    {
        using var client = Client(Guid.NewGuid());
        var response = await client.GetAsync(url);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task GetRoadmap_Corporation_ReturnsSecBarangayFireNumbered1To3()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.GetAsync("/api/roadmap");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var roadmap = await Read<RoadmapResponse>(response);
        Assert.Equal("Corporation", roadmap.BusinessType);
        Assert.Equal("Food and Beverage", roadmap.CategoryName);
        Assert.Equal("Pasig", roadmap.CityName);
        Assert.Equal("Started", roadmap.RegistrationStatus.ToString());
        Assert.Equal(new[] { 1, 2, 3 }, roadmap.Steps.Select(s => s.Number));
        Assert.Equal(new[] { SecId, BarangayId, FireId }, roadmap.Steps.Select(s => s.StepId));
        Assert.Equal(new[] { 0, 2, 0 }, roadmap.Steps.Select(s => s.RequirementCount));
        Assert.Equal("Only if your place is newly built or renovated", roadmap.Steps[2].ConditionNote);
    }

    [Fact]
    public async Task GetRoadmap_SoleProprietorship_StartsWithDti()
    {
        using var client = Client(await UserWithProfile("Sole Proprietorship"));
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(new[] { DtiId, BarangayId, FireId }, roadmap.Steps.Select(s => s.StepId));
        Assert.Equal((1, DtiId), (roadmap.Steps[0].Number, roadmap.Steps[0].StepId));
    }

    [Fact]
    public async Task GetRoadmap_SecondCall_ReturnsSameRoadmapAndSavesNothingNew()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var first = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        var second = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));

        Assert.Equal(first.RoadmapId, second.RoadmapId);
        Assert.Equal(1, SavedRoadmapCount(user));
    }

    [Fact]
    public async Task GetRoadmap_UsesSavedSteps_NotCurrentRules()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var first = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.RoadmapProgress.RemoveRange(db.RoadmapProgress.Where(p => p.RoadmapId == first.RoadmapId && p.StepId == FireId));
            db.SaveChanges();
        }

        var second = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(new[] { SecId, BarangayId }, second.Steps.Select(s => s.StepId));
    }

    private static async Task PutProfile(HttpClient client, string name, string businessType, Guid categoryId, string status)
    {
        var json = $"{{\"businessName\":\"{name}\",\"businessType\":\"{businessType}\",\"categoryId\":\"{categoryId}\",\"registrationStatus\":\"{status}\"}}";
        var response = await client.PutAsync("/api/business-profile", new StringContent(json, Encoding.UTF8, "application/json"));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private List<RoadmapProgress> SavedSteps(Guid user)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return db.RoadmapProgress
            .Where(p => db.UserRoadmaps.Any(r => r.Id == p.RoadmapId && db.BusinessProfiles.Any(b => b.Id == r.BusinessId && b.UserId == user)))
            .OrderBy(p => p.SortOrder)
            .ToList();
    }

    [Fact]
    public async Task PutProfile_BusinessTypeChanges_RebuildsSameRoadmapInPlace()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var first = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));

        await PutProfile(client, "Shop", "Sole Proprietorship", FoodId, "Started");
        Assert.Equal(1, SavedRoadmapCount(user));

        var second = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(first.RoadmapId, second.RoadmapId);
        Assert.Equal(new[] { DtiId, BarangayId, FireId }, second.Steps.Select(s => s.StepId));
    }

    [Fact]
    public async Task PutProfile_CategoryChanges_RebuildsSameRoadmapInPlace()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var first = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(new[] { SecId, BarangayId, FireId }, first.Steps.Select(s => s.StepId));

        await PutProfile(client, "Shop", "Corporation", RetailId, "Started");

        var second = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(first.RoadmapId, second.RoadmapId);
        Assert.Equal(new[] { SecId, BarangayId, FireId, RetailStepId }, second.Steps.Select(s => s.StepId));
        Assert.Equal("Retail", second.CategoryName);
        var retail = SavedSteps(user).Single(p => p.StepId == RetailStepId);
        Assert.Equal(RoadmapStepStatus.NotStarted, retail.Status);
        Assert.Null(retail.CompletedAt);
    }

    [Fact]
    public async Task PutProfile_RetailToFood_KeepsDoneStepDropsRetailStepKeepsRequirementProgress()
    {
        var user = Guid.NewGuid();
        using var client = Client(user);
        await PutProfile(client, "Shop", "Corporation", RetailId, "Started");
        var first = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        var doneAt = new DateTimeOffset(2026, 10, 20, 0, 0, 0, TimeSpan.Zero);
        var sharedRowIds = SavedSteps(user).Where(p => p.StepId != RetailStepId).Select(p => p.Id).ToList();

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var rows = db.RoadmapProgress.Where(p => p.RoadmapId == first.RoadmapId).ToList();
            var barangay = rows.Single(p => p.StepId == BarangayId);
            barangay.Status = RoadmapStepStatus.Completed;
            barangay.CompletedAt = doneAt;
            barangay.SortOrder = 99;
            rows.Single(p => p.StepId == RetailStepId).Status = RoadmapStepStatus.Completed;
            db.RequirementProgress.Add(new RequirementProgress { RoadmapId = first.RoadmapId, RequirementId = RetailReq, IsPrepared = true, UpdatedAt = doneAt });
            db.SaveChanges();
        }

        await PutProfile(client, "Shop", "Corporation", FoodId, "Started");

        var second = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(first.RoadmapId, second.RoadmapId);
        var saved = SavedSteps(user);
        Assert.Equal(new[] { SecId, BarangayId, FireId }, saved.Select(p => p.StepId));
        Assert.Equal(sharedRowIds, saved.Select(p => p.Id));
        Assert.Equal(new[] { 1, 2, 3 }, saved.Select(p => p.SortOrder));
        Assert.Equal(RoadmapStepStatus.Completed, saved[1].Status);
        Assert.Equal(doneAt, saved[1].CompletedAt);
        Assert.Equal(RoadmapStepStatus.NotStarted, saved[0].Status);
        Assert.Equal(RoadmapStepStatus.NotStarted, saved[2].Status);
        Assert.DoesNotContain(saved, p => p.StepId == RetailStepId);

        using var scope2 = _factory.Services.CreateScope();
        var db2 = scope2.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.True(db2.RequirementProgress.Any(r => r.RoadmapId == first.RoadmapId && r.RequirementId == RetailReq && r.IsPrepared));
    }

    [Fact]
    public async Task PutProfile_SameTypeAndCategory_ChangesNothing()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        await client.GetAsync("/api/roadmap");
        var before = SavedSteps(user).Select(p => (p.Id, p.StepId, p.Status, p.SortOrder)).ToList();

        await PutProfile(client, "Renamed Shop", "Corporation", FoodId, "Planning");

        Assert.Equal(before, SavedSteps(user).Select(p => (p.Id, p.StepId, p.Status, p.SortOrder)).ToList());
    }

    [Fact]
    public async Task PutProfile_ChangeBeforeRoadmapBuilt_NextGetBuildsNewRoadmap()
    {
        var user = await UserWithProfile();
        using var client = Client(user);

        await PutProfile(client, "Shop", "Sole Proprietorship", FoodId, "Started");
        Assert.Equal(0, SavedRoadmapCount(user));

        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(new[] { DtiId, BarangayId, FireId }, roadmap.Steps.Select(s => s.StepId));
    }

    [Fact]
    public async Task PutProfile_OnlyNameAndRegistrationStatusChange_KeepsRoadmap()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var first = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));

        await PutProfile(client, "Renamed Shop", "Corporation", FoodId, "Planning");

        var second = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(first.RoadmapId, second.RoadmapId);
        Assert.Equal(new[] { SecId, BarangayId, FireId }, second.Steps.Select(s => s.StepId));
        Assert.Equal(1, SavedRoadmapCount(user));
    }

    [Fact]
    public async Task GetStep_Barangay_ReturnsDetailRequirementsAndNeighbours()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.GetAsync("/api/roadmap/steps/2");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var step = await Read<StepDetailResponse>(response);
        Assert.Equal((2, 3, BarangayId), (step.Number, step.TotalSteps, step.StepId));
        Assert.Equal(("Barangay", "Barangay hall", "Barangay step."), (step.Name, step.Agency, step.Description));
        Assert.Equal(new[] { "Go to the barangay hall.", "Pay the fee." }, step.Actions);
        Assert.Null(step.ConditionNote);
        Assert.Equal((1, 3), (step.PreviousNumber, step.NextNumber));

        Assert.Equal(new[] { ValidIdReq, SanitaryReq }, step.Requirements.Select(r => r.Id));
        Assert.Equal(new string?[] { null, "Food and Beverage" }, step.Requirements.Select(r => r.AppliesTo));
        Assert.Equal("Any government ID.", step.Requirements[0].Description);
        Assert.Equal(new SourceResponse("Test Charter", "https://example.test/charter", new DateOnly(2026, 10, 5)), step.Requirements[0].Source);
        Assert.Null(step.Requirements[1].Source);
    }

    [Fact]
    public async Task GetStep_OfficesAreScopedToTheStepAndCityAndReturnedInResearchOrder()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        var bpldStepId = Guid.NewGuid();
        var branches = new[] { "Annex 1", "Annex 2", "Bridgetowne", "Mutya ng Pasig Mega Market" };

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var cityId = db.BusinessProfiles.Single(p => p.UserId == user).CityId;
            db.RegistrationSteps.Add(new RegistrationStep
            {
                Id = bpldStepId, Name = "Business Application Form and Documents", Agency = "BPLD",
                Description = "Apply for your business permit.", Actions = "Submit the form."
            });
            db.RoadmapProgress.AddRange(
                new RoadmapProgress { RoadmapId = roadmap.RoadmapId, StepId = RetailStepId, SortOrder = 4 },
                new RoadmapProgress { RoadmapId = roadmap.RoadmapId, StepId = bpldStepId, SortOrder = 5 });

            for (var i = branches.Length - 1; i >= 0; i--)
            {
                db.Offices.Add(new Office
                {
                    StepId = bpldStepId, CityId = cityId, SortOrder = i + 1, Name = branches[i],
                    Access = OfficeAccess.InPerson, Source = "BPLD Citizen's Charter", IsVerified = true
                });
            }

            db.Offices.AddRange(
                new Office { StepId = bpldStepId, CityId = Guid.NewGuid(), Name = "Other city", Source = "Test" },
                new Office { StepId = BarangayId, Name = "Barangay hall", Access = OfficeAccess.InPerson, Source = "Test" });
            await db.SaveChangesAsync();
        }

        var step2 = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/2"));
        Assert.False(Assert.Single(step2.Offices).IsVerified);

        var step5 = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/5"));
        Assert.Equal(branches, step5.Offices.Select(o => o.Name));
        Assert.All(step5.Offices, o => Assert.Equal(OfficeAccess.InPerson, o.Access));

        using var contextScope = _factory.Services.CreateScope();
        var contextDb = contextScope.ServiceProvider.GetRequiredService<AppDbContext>();
        var context = Assert.IsType<RoadmapPromptContext>(await RoadmapPromptContext.LoadAsync(contextDb, user, 5, default));
        var expectedOffices = branches.Select(b => $"Office: {b} (InPerson, verified)")
            .Prepend("Office: Barangay hall (InPerson, unverified)");
        Assert.Equal(expectedOffices,
            context.Roadmap.Split('\n').Where(line => line.StartsWith("Office: ", StringComparison.Ordinal)));
    }

    [Fact]
    public async Task GetStep_FirstAndLast_HaveNoPreviousOrNext()
    {
        using var client = Client(await UserWithProfile());
        var first = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/1"));
        var last = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/3"));

        Assert.Equal((SecId, (int?)null, (int?)2), (first.StepId, first.PreviousNumber, first.NextNumber));
        Assert.Equal((FireId, (int?)2, (int?)null), (last.StepId, last.PreviousNumber, last.NextNumber));
        Assert.Equal("Only if your place is newly built or renovated", last.ConditionNote);
        Assert.Empty(last.Requirements);
    }

    [Fact]
    public async Task GetStep_BeforeGetRoadmap_BuildsTheRoadmapOnce()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var step = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/1"));
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));

        Assert.Equal(roadmap.Steps[0].StepId, step.StepId);
        Assert.Equal(1, SavedRoadmapCount(user));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(4)]
    public async Task GetStep_NumberNotInRoadmap_Returns404Problem(int number)
    {
        using var client = Client(await UserWithProfile());
        var response = await client.GetAsync($"/api/roadmap/steps/{number}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task GetStep_SavedStepNoLongerInRules_KeepsItsRequirements()
    {
        using var client = Client(await UserWithProfile("Partnership"));
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(new[] { PartnershipId, BarangayId, FireId }, roadmap.Steps.Select(s => s.StepId));

        // A knowledge-base edit removes the step's include rule after the roadmap was saved.
        RoadmapRule stepRule;
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            stepRule = db.RoadmapRules.Single(r => r.StepId == PartnershipId && r.RequirementId == null);
            db.RoadmapRules.Remove(stepRule);
            db.SaveChanges();
        }

        try
        {
            var after = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
            var step = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/1"));

            Assert.Equal(1, after.Steps[0].RequirementCount);
            Assert.Equal(new[] { PartnershipDeedReq }, step.Requirements.Select(r => r.Id));
        }
        finally
        {
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.RoadmapRules.Add(stepRule);
            db.SaveChanges();
        }
    }

    [Fact]
    public async Task GetDocuments_ReturnsDocumentsResponse()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.GetAsync("/api/roadmap/documents");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var docs = await Read<DocumentsResponse>(response);
        Assert.NotNull(docs.Steps);
        Assert.True(docs.TotalCount >= 0);
    }

    [Fact]
    public async Task GetDocuments_TwoChecked_PreparedCountIsTwoAndTotalsMatchSteps()
    {
        using var client = Client(await UserWithProfile());
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsJsonAsync($"/api/roadmap/requirements/{SanitaryReq}", new { isPrepared = true })).StatusCode);

        var docs = await Read<DocumentsResponse>(await client.GetAsync("/api/roadmap/documents"));

        Assert.Equal(2, docs.PreparedCount);
        // Food + Corporation: SEC and Fire have no requirements, Barangay has Valid ID and Sanitary permit (Retail permit is excluded).
        Assert.Equal(2, docs.TotalCount);
        Assert.Equal(docs.Steps.Sum(s => s.Requirements.Count), docs.TotalCount);
        Assert.Equal(docs.Steps.Sum(s => s.Requirements.Count(r => r.IsPrepared)), docs.PreparedCount);
        Assert.Equal(2, docs.Steps[1].Requirements.Count(r => r.IsPrepared));
    }

    [Fact]
    public async Task UpdateStepStatus_MissingCompleted_ReturnsValidationProblem()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task UpdateRequirement_MissingIsPrepared_ReturnsValidationProblem()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task UpdateStepStatus_SetsCompletedAndTimestamp()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(RoadmapStepStatus.Completed, roadmap.Steps[0].Status);
        Assert.Equal(1, roadmap.CompletedSteps);
        Assert.Equal(33, roadmap.ProgressPercent);
        Assert.Equal(2, roadmap.NextStepNumber);

        var stepDetail = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/1"));
        Assert.Equal(RoadmapStepStatus.Completed, stepDetail.Status);
        Assert.NotNull(stepDetail.CompletedAt);
    }

    [Fact]
    public async Task UpdateStepStatus_RevertToNotStartedClearsTimestamp()
    {
        using var client = Client(await UserWithProfile());
        await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = true });
        var response = await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = false });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(RoadmapStepStatus.NotStarted, roadmap.Steps[0].Status);
        Assert.Equal(0, roadmap.CompletedSteps);
        Assert.Equal(0, roadmap.ProgressPercent);
        Assert.Equal(1, roadmap.NextStepNumber);

        var stepDetail = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/1"));
        Assert.Equal(RoadmapStepStatus.NotStarted, stepDetail.Status);
        Assert.Null(stepDetail.CompletedAt);
    }

    [Fact]
    public async Task UpdateStepStatus_CompleteAgain_KeepsOriginalCompletedAt()
    {
        using var client = Client(await UserWithProfile());
        await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = true });
        var first = (await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/1"))).CompletedAt;
        Assert.NotNull(first);

        var response = await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var second = (await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/1"))).CompletedAt;
        Assert.Equal(first, second);
    }

    [Fact]
    public async Task UpdateStepStatus_AllComplete_NextStepNumberIsNull()
    {
        using var client = Client(await UserWithProfile());
        await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = true });
        await client.PutAsJsonAsync("/api/roadmap/steps/2/status", new { completed = true });
        var response = await client.PutAsJsonAsync("/api/roadmap/steps/3/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(3, roadmap.CompletedSteps);
        Assert.Equal(100, roadmap.ProgressPercent);
        Assert.Null(roadmap.NextStepNumber);
    }

    [Fact]
    public async Task UpdateStepStatus_InvalidStepNumber_Returns404()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync("/api/roadmap/steps/99/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task UpdateStepStatus_NoBusinessProfile_Returns404()
    {
        using var client = Client(Guid.NewGuid());
        var response = await client.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task UpdateStepStatus_OtherUsersRoadmap_IsNotChanged()
    {
        using var a = Client(await UserWithProfile());
        using var b = Client(await UserWithProfile());
        var response = await b.PutAsJsonAsync("/api/roadmap/steps/1/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var forA = await Read<StepDetailResponse>(await a.GetAsync("/api/roadmap/steps/1"));
        Assert.Equal(RoadmapStepStatus.NotStarted, forA.Status);
        Assert.Null(forA.CompletedAt);
        var forB = await Read<StepDetailResponse>(await b.GetAsync("/api/roadmap/steps/1"));
        Assert.Equal(RoadmapStepStatus.Completed, forB.Status);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(0)]
    [InlineData(4)]
    public async Task UpdateStepStatus_StepZeroAndTotalPlusOne_Returns404(int number)
    {
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync($"/api/roadmap/steps/{number}/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateRequirement_SetsInProgressStatus()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var putReqResponse = await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NoContent, putReqResponse.StatusCode);

        var roadmapResponse = await client.GetAsync("/api/roadmap");
        var roadmap = await Read<RoadmapResponse>(roadmapResponse);
        Assert.Equal(RoadmapStepStatus.InProgress, roadmap.Steps[1].Status);
        Assert.Equal(1, roadmap.Steps[1].PreparedCount);
    }

    [Fact]
    public async Task UpdateRequirement_OnNotDoneStep_StepAndDocumentsAlsoReportInProgress()
    {
        using var client = Client(await UserWithProfile());
        await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });

        var step = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/2"));
        Assert.Equal(RoadmapStepStatus.InProgress, step.Status);
        var docs = await Read<DocumentsResponse>(await client.GetAsync("/api/roadmap/documents"));
        Assert.Equal(RoadmapStepStatus.InProgress, docs.Steps[1].Status);
    }

    [Fact]
    public async Task UpdateStepStatus_CompletedStepWithPreparedRequirements_StaysCompleted()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        var statusResponse = await client.PutAsJsonAsync("/api/roadmap/steps/2/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NoContent, statusResponse.StatusCode);

        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(RoadmapStepStatus.Completed, roadmap.Steps[1].Status);
        var step = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/2"));
        Assert.Equal(RoadmapStepStatus.Completed, step.Status);
    }

    [Fact]
    public async Task UpdateRequirement_Valid_ReturnsNoContent()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    // 401 for both PUTs is covered with the real JWT pipeline in HealthAndAuthTests.

    [Fact]
    public async Task UpdateRequirement_Valid_PersistsOnGet()
    {
        using var client = Client(await UserWithProfile());
        var putResponse = await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NoContent, putResponse.StatusCode);

        var stepDetail = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/2"));
        var req = stepDetail.Requirements.Single(r => r.Id == ValidIdReq);
        Assert.True(req.IsPrepared);
    }

    [Fact]
    public async Task UpdateRequirement_CheckThenUncheck_UpsertsOneRowAndSetsUpdatedAt()
    {
        var user = await UserWithProfile();
        using var client = Client(user);
        var before = DateTimeOffset.UtcNow;
        await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        Assert.True(SavedRequirementProgress(user, ValidIdReq).Single().UpdatedAt >= before);

        var beforeUncheck = DateTimeOffset.UtcNow;
        var response = await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = false });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var row = SavedRequirementProgress(user, ValidIdReq).Single();
        Assert.False(row.IsPrepared);
        Assert.True(row.UpdatedAt >= beforeUncheck);
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(0, roadmap.Steps[1].PreparedCount);
        Assert.Equal(RoadmapStepStatus.NotStarted, roadmap.Steps[1].Status);
    }

    [Fact]
    public async Task UpdateRequirement_AllDocumentsChecked_StepIsInProgressNotCompleted()
    {
        using var client = Client(await UserWithProfile());
        await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        await client.PutAsJsonAsync($"/api/roadmap/requirements/{SanitaryReq}", new { isPrepared = true });

        // D17: papers ready does not finish the step.
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(2, roadmap.Steps[1].PreparedCount);
        Assert.Equal(RoadmapStepStatus.InProgress, roadmap.Steps[1].Status);
        Assert.Equal(0, roadmap.CompletedSteps);
        Assert.Equal(1, roadmap.NextStepNumber);
    }

    private List<RequirementProgress> SavedRequirementProgress(Guid user, Guid requirementId)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return db.RequirementProgress
            .Where(p => p.RequirementId == requirementId && db.UserRoadmaps.Any(r => r.Id == p.RoadmapId && db.BusinessProfiles.Any(b => b.Id == r.BusinessId && b.UserId == user)))
            .ToList();
    }

    [Fact]
    public async Task UpdateRequirement_NotInRoadmap_Returns404()
    {
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync($"/api/roadmap/requirements/{Guid.NewGuid()}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task UpdateRequirement_NoBusinessProfile_Returns404()
    {
        using var client = Client(Guid.NewGuid());
        var response = await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task UpdateRequirement_RequirementNotInUserCategory_Returns404()
    {
        // RetailReq belongs to Retail category, but user is Food and Beverage
        using var client = Client(await UserWithProfile());
        var response = await client.PutAsJsonAsync($"/api/roadmap/requirements/{RetailReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task UpdateRequirement_OtherUsersRoadmap_IsNotAffected()
    {
        var userA = await UserWithProfile();
        var userB = await UserWithProfile();
        using var clientA = Client(userA);
        using var clientB = Client(userB);

        var put = await clientA.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NoContent, put.StatusCode);
        // B writes the same requirement after A: an upsert not scoped to B's roadmap would overwrite A's row.
        await clientB.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        await clientB.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = false });

        var stepA = await Read<StepDetailResponse>(await clientA.GetAsync("/api/roadmap/steps/2"));
        var stepB = await Read<StepDetailResponse>(await clientB.GetAsync("/api/roadmap/steps/2"));

        Assert.True(stepA.Requirements.Single(r => r.Id == ValidIdReq).IsPrepared);
        Assert.False(stepB.Requirements.Single(r => r.Id == ValidIdReq).IsPrepared);
    }

    [Fact]
    public async Task PromptContext_CheckingDocumentOnlyChangesCallersProgress()
    {
        var user = await UserWithProfile();
        var otherUser = await UserWithProfile();
        using var client = Client(user);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var before = Assert.IsType<RoadmapPromptContext>(await RoadmapPromptContext.LoadAsync(db, user, 2, default));

        var update = await client.PutAsJsonAsync($"/api/roadmap/requirements/{ValidIdReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);
        var after = Assert.IsType<RoadmapPromptContext>(await RoadmapPromptContext.LoadAsync(db, user, 2, default));
        var other = Assert.IsType<RoadmapPromptContext>(await RoadmapPromptContext.LoadAsync(db, otherUser, 2, default));

        Assert.Equal(before.Roadmap, after.Roadmap);
        Assert.Equal(before.CurrentStep, after.CurrentStep);
        Assert.Equal(before, other);
        Assert.Contains("Step 2: Barangay — InProgress\nChecked documents: Valid ID", after.Progress);

        var complete = await client.PutAsJsonAsync("/api/roadmap/steps/2/status", new { completed = true });
        Assert.Equal(HttpStatusCode.NoContent, complete.StatusCode);
        var secondUpdate = await client.PutAsJsonAsync($"/api/roadmap/requirements/{SanitaryReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NoContent, secondUpdate.StatusCode);
        var completed = Assert.IsType<RoadmapPromptContext>(await RoadmapPromptContext.LoadAsync(db, user, 2, default));
        Assert.Equal(before.Roadmap, completed.Roadmap);
        Assert.Contains("Step 2: Barangay — Completed\nChecked documents: Valid ID, Sanitary permit", completed.Progress);
    }

    [Fact]
    public async Task UpdateRequirement_IgnoresRowsForRemovedRequirements_AndRestoresWhenApplicable()
    {
        // Start as Retail corporation so RetailReq applies to Barangay step
        var user = Guid.NewGuid();
        using var client = Client(user);
        await PutProfile(client, "Retail Shop", "Corporation", RetailId, "Started");

        var putRes = await client.PutAsJsonAsync($"/api/roadmap/requirements/{RetailReq}", new { isPrepared = true });
        Assert.Equal(HttpStatusCode.NoContent, putRes.StatusCode);

        // Verify preparedCount on step 2 (Barangay) is 1
        var roadmapBefore = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(1, roadmapBefore.Steps.Single(s => s.Number == 2).PreparedCount);

        // Switch category to Food and Beverage (RetailReq no longer applies, SanitaryReq applies instead)
        await PutProfile(client, "Food Shop", "Corporation", FoodId, "Started");

        // Verify preparedCount on step 2 ignores RetailReq row (D19) -> preparedCount becomes 0
        var roadmapAfter = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(0, roadmapAfter.Steps.Single(s => s.Number == 2).PreparedCount);
        var stepAfter = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/2"));
        Assert.Equal(RoadmapStepStatus.NotStarted, stepAfter.Status);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var context = Assert.IsType<RoadmapPromptContext>(await RoadmapPromptContext.LoadAsync(db, user, null, default));
        Assert.DoesNotContain("Retail permit", context.Text);
        Assert.Contains("Step 2: Barangay — NotStarted\nChecked documents: None", context.Progress);

        // Switch back to Retail category -> preparedCount returns to 1 (row was ignored, not deleted)
        await PutProfile(client, "Retail Shop", "Corporation", RetailId, "Started");
        var roadmapRestored = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        Assert.Equal(1, roadmapRestored.Steps.Single(s => s.Number == 2).PreparedCount);
    }

    [Fact]
    public async Task RoadmapAndDocuments_ApplyD28CountsForSomeBusinessesRequirements()
    {
        var user = Guid.NewGuid();
        using var client = Client(user);
        await PutProfile(client, "Services Shop", "Corporation", ServicesId, "Planning");

        // Unchecked "If your business..." doc is excluded from ready/total counts on both /roadmap and /roadmap/documents (D28)
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        var docs = await Read<DocumentsResponse>(await client.GetAsync("/api/roadmap/documents"));
        var barangay = roadmap.Steps.Single(s => s.Number == 2);

        Assert.Equal(1, barangay.RequirementCount);
        Assert.Equal(0, barangay.PreparedCount);
        Assert.Equal(1, roadmap.Steps.Sum(s => s.RequirementCount));
        Assert.Equal(0, roadmap.Steps.Sum(s => s.PreparedCount));
        Assert.Equal(1, docs.TotalCount);
        Assert.Equal(0, docs.PreparedCount);
        Assert.Equal(2, docs.Steps.Single(s => s.Number == 2).Requirements.Count);

        // Checking the conditional doc includes it in both ready and total counts and marks the step InProgress (D17 + D28)
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsJsonAsync($"/api/roadmap/requirements/{TravelAgencyReq}", new { isPrepared = true })).StatusCode);

        var roadmapChecked = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        var docsChecked = await Read<DocumentsResponse>(await client.GetAsync("/api/roadmap/documents"));
        var barangayChecked = roadmapChecked.Steps.Single(s => s.Number == 2);

        Assert.Equal(2, barangayChecked.RequirementCount);
        Assert.Equal(1, barangayChecked.PreparedCount);
        Assert.Equal(RoadmapStepStatus.InProgress, barangayChecked.Status);
        Assert.Equal(2, docsChecked.TotalCount);
        Assert.Equal(1, docsChecked.PreparedCount);
        Assert.Equal(RoadmapStepStatus.InProgress, docsChecked.Steps.Single(s => s.Number == 2).Status);

        // Switching to Food hides the checked Services conditional doc (D19)
        await PutProfile(client, "Services Shop", "Corporation", FoodId, "Planning");
        var roadmapFood = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        var docsFood = await Read<DocumentsResponse>(await client.GetAsync("/api/roadmap/documents"));

        Assert.Equal(2, roadmapFood.Steps.Single(s => s.Number == 2).RequirementCount);
        Assert.Equal(0, roadmapFood.Steps.Single(s => s.Number == 2).PreparedCount);
        Assert.Equal(2, docsFood.TotalCount);
        Assert.Equal(0, docsFood.PreparedCount);
    }

    // D35: a conditional document can be marked as not applying, with a reason. It then leaves every count.
    private async Task<(HttpClient Client, Guid User)> RetailUser()
    {
        var user = Guid.NewGuid();
        var client = Client(user);
        await PutProfile(client, "Home Store", "Sole Proprietorship", RetailId, "Planning");
        return (client, user);
    }

    private static Task<HttpResponseMessage> PutNotApplicable(HttpClient client, Guid requirementId, string? reason) =>
        client.PutAsJsonAsync($"/api/roadmap/requirements/{requirementId}/not-applicable", new { reason });

    private async Task<(int StepTotal, int DocumentsTotal, RequirementResponse Retail)> Counts(HttpClient client)
    {
        var roadmap = await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"));
        var docs = await Read<DocumentsResponse>(await client.GetAsync("/api/roadmap/documents"));
        var step = await Read<StepDetailResponse>(await client.GetAsync("/api/roadmap/steps/2"));
        var fromDocs = docs.Steps[1].Requirements.Single(r => r.Id == RetailReq);
        var fromStep = step.Requirements.Single(r => r.Id == RetailReq);
        Assert.Equal((fromStep.MayNotApply, fromStep.NotApplicableReason), (fromDocs.MayNotApply, fromDocs.NotApplicableReason));
        return (roadmap.Steps[1].RequirementCount, docs.TotalCount, step.Requirements.Single(r => r.Id == RetailReq));
    }

    [Fact]
    public async Task NotApplicable_ConditionalDocument_LeavesEveryCount_UntilCleared()
    {
        var (client, _) = await RetailUser();
        using var _c = client;

        var before = await Counts(client);
        Assert.Equal((2, 2), (before.StepTotal, before.DocumentsTotal));
        Assert.True(before.Retail.MayNotApply);
        Assert.Null(before.Retail.NotApplicableReason);

        Assert.Equal(HttpStatusCode.NoContent, (await PutNotApplicable(client, RetailReq, "  I only sell online.  ")).StatusCode);
        var skipped = await Counts(client);
        Assert.Equal((1, 1), (skipped.StepTotal, skipped.DocumentsTotal));
        Assert.Equal("I only sell online.", skipped.Retail.NotApplicableReason);

        Assert.Equal(HttpStatusCode.NoContent, (await PutNotApplicable(client, RetailReq, null)).StatusCode);
        var restored = await Counts(client);
        Assert.Equal((2, 2), (restored.StepTotal, restored.DocumentsTotal));
        Assert.Null(restored.Retail.NotApplicableReason);
    }

    [Fact]
    public async Task NotApplicable_CheckedDocument_IsUnchecked_AndCheckingAgainMeansItApplies()
    {
        var (client, user) = await RetailUser();
        using var _c = client;
        await client.PutAsJsonAsync($"/api/roadmap/requirements/{RetailReq}", new { isPrepared = true });

        await PutNotApplicable(client, RetailReq, "Not needed for my store.");
        var row = SavedRequirementProgress(user, RetailReq).Single();
        Assert.Equal((false, "Not needed for my store."), (row.IsPrepared, row.NotApplicableReason));
        Assert.Equal(0, (await Read<RoadmapResponse>(await client.GetAsync("/api/roadmap"))).Steps[1].PreparedCount);

        await client.PutAsJsonAsync($"/api/roadmap/requirements/{RetailReq}", new { isPrepared = true });
        row = SavedRequirementProgress(user, RetailReq).Single();
        Assert.Equal((true, (string?)null), (row.IsPrepared, row.NotApplicableReason));
        var counts = await Counts(client);
        Assert.Equal((2, 2), (counts.StepTotal, counts.DocumentsTotal));
    }

    [Fact]
    public async Task NotApplicable_DocumentThatAlwaysApplies_ReturnsValidationProblem()
    {
        var (client, user) = await RetailUser();
        using var _c = client;

        var response = await PutNotApplicable(client, ValidIdReq, "I have no ID.");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("always applies", await response.Content.ReadAsStringAsync());
        Assert.Empty(SavedRequirementProgress(user, ValidIdReq));
    }

    [Theory]
    [InlineData("   ")]
    [InlineData("")]
    public async Task NotApplicable_BlankReason_ReturnsValidationProblem(string reason)
    {
        var (client, _) = await RetailUser();
        using var _c = client;
        var response = await PutNotApplicable(client, RetailReq, reason);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("reason", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task NotApplicable_ReasonOver200Characters_ReturnsValidationProblem()
    {
        var (client, _) = await RetailUser();
        using var _c = client;
        Assert.Equal(HttpStatusCode.NoContent, (await PutNotApplicable(client, RetailReq, new string('a', 200))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await PutNotApplicable(client, RetailReq, new string('a', 201))).StatusCode);
    }

    [Fact]
    public async Task NotApplicable_DocumentNotInRoadmap_Returns404()
    {
        using var client = Client(await UserWithProfile()); // Food: no Retail permit
        var response = await PutNotApplicable(client, RetailReq, "Not mine.");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }
}
