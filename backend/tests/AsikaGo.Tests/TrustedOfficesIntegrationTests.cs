using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using AsikaGo.Api.Features.Assistant;
using AsikaGo.Api.Features.Roadmap;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace AsikaGo.Tests;

// Proves the migrated office rows (Step 2 Barangay fallback contacts + Step 10 BIR RDO 43 East Wing)
// flow cleanly through GET /api/roadmap/steps/{n}, RoadmapPromptContext, and POST /api/assistant/ask.
public class TrustedOfficesIntegrationTests : IClassFixture<AssistantFactory>
{
    private static readonly Guid PasigCityId = new("11111111-1111-1111-1111-111111111103");
    private static readonly Guid RetailId = new("22222222-2222-2222-2222-222222222202");
    private static readonly Guid Step1AId = new("44444444-4444-4444-4444-00000000001a");
    private static readonly Guid Step1BId = new("44444444-4444-4444-4444-00000000001b");
    private static readonly Guid Step2Id = new("44444444-4444-4444-4444-000000000002");
    private static readonly Guid Step10AId = new("44444444-4444-4444-4444-00000000010a");
    private static readonly Guid Step10BId = new("44444444-4444-4444-4444-00000000010b");

    private static readonly JsonSerializerOptions JsonOptions =
        new() { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter() } };

    private readonly AssistantFactory _factory;

    public TrustedOfficesIntegrationTests(AssistantFactory factory)
    {
        _factory = factory;
        SeedMigratedOffices();
    }

    private void SeedMigratedOffices()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (db.RegistrationSteps.Any(s => s.Id == Step2Id)) return;

        db.RegistrationSteps.AddRange(
            new RegistrationStep { Id = Step1AId, Name = "Register Business Name through BNRS", Agency = "DTI", Description = "DTI step.", Actions = "Register online." },
            new RegistrationStep { Id = Step1BId, Name = "Company registration with SEC", Agency = "SEC", Description = "SEC step.", Actions = "Register on eSPARC." },
            new RegistrationStep { Id = Step2Id, Name = "Barangay Business Clearance", Agency = "Barangay hall of your business address", Description = "Barangay clearance.", Actions = "Go to your barangay hall." },
            new RegistrationStep { Id = Step10AId, Name = "BIR Registration (Sole Proprietorship)", Agency = "BIR RDO 43", Description = "Register with BIR.", Actions = "Apply online or visit BIR RDO 43." },
            new RegistrationStep { Id = Step10BId, Name = "BIR Registration (Corporation / Partnership)", Agency = "BIR RDO 43", Description = "Register with BIR.", Actions = "Apply online or visit BIR RDO 43." });

        db.RoadmapRules.AddRange(
            Rule(Step1AId, 1, "Sole Proprietorship"),
            Rule(Step1BId, 1, "Corporation"),
            Rule(Step2Id, 2),
            Rule(Step10AId, 3, "Sole Proprietorship"),
            Rule(Step10BId, 3, "Corporation"));

        // Mirrors the post-migration state produced by UpdateTrustedPasigOffices.
        db.Offices.AddRange(
            new Office
            {
                Id = new("77777777-7777-7777-7777-000000000003"),
                StepId = Step2Id,
                CityId = PasigCityId,
                SortOrder = 1,
                Name = "Barangay hall (where your business is located)",
                Access = OfficeAccess.InPerson,
                Address = "Your local barangay hall in Pasig City (exact address, phone, and hours vary by barangay)",
                Website = "https://pasigcity.gov.ph/about-pasig-city/directory",
                Hours = null,
                Source = "Pasig City Government Directory (https://pasigcity.gov.ph/about-pasig-city/directory)",
                CheckedOn = new DateOnly(2026, 12, 13),
                IsVerified = false,
            },
            new Office
            {
                Id = new("77777777-7777-7777-7777-000000000030"),
                StepId = Step2Id,
                CityId = PasigCityId,
                SortOrder = 2,
                Name = "Pasig City Barangay Affairs (CRIO) — to confirm your barangay hall",
                Access = OfficeAccess.InPerson,
                Address = "3/F, Temporary Pasig City Hall, Eulogio Amang Rodriguez Ave., Bridgetowne, Rosario, Pasig City",
                Website = "https://pasigcity.gov.ph/about-pasig-city/directory",
                Hours = "Mon-Thu, 7:00 AM-6:00 PM",
                Phone = "(02) 8643-1111 local 1851",
                Email = "crio-bao@pasigcity.gov.ph",
                MapsUrl = "https://maps.app.goo.gl/QbDeGZrUv2jTp7859",
                Source = "Pasig City Government Directory (https://pasigcity.gov.ph/about-pasig-city/directory); Pasig City EO PCG-03 s. 2025; EO PCG-22 s. 2026",
                CheckedOn = new DateOnly(2026, 12, 13),
                IsVerified = true,
            },
            new Office
            {
                Id = new("77777777-7777-7777-7777-000000000031"),
                StepId = Step2Id,
                CityId = PasigCityId,
                SortOrder = 3,
                Name = "Liga ng mga Barangay (LNB) Pasig — to confirm your barangay hall",
                Access = OfficeAccess.InPerson,
                Address = "2/F, Temporary Pasig City Hall, Eulogio Amang Rodriguez Ave., Bridgetowne, Rosario, Pasig City",
                Website = "https://pasigcity.gov.ph/about-pasig-city/directory",
                Hours = "Mon-Thu, 7:00 AM-6:00 PM",
                Phone = "(02) 8643-1111 local 1762",
                MapsUrl = "https://maps.app.goo.gl/QbDeGZrUv2jTp7859",
                Source = "Pasig City Government Directory (https://pasigcity.gov.ph/about-pasig-city/directory); EO PCG-22 s. 2026",
                CheckedOn = new DateOnly(2026, 12, 13),
                IsVerified = true,
            },
            new Office
            {
                Id = new("77777777-7777-7777-7777-000000000026"),
                StepId = Step10AId,
                CityId = PasigCityId,
                SortOrder = 1,
                Name = "Bureau of Internal Revenue (BIR), Revenue District Office No. 43",
                Access = OfficeAccess.Online,
                Website = "https://orus.bir.gov.ph/",
                Hours = "24/7",
                Phone = "(02) 8898-4500",
                Email = "rdo_43css@bir.gov.ph",
                Source = "BIR ORUS; BIR RMC No. 10-2025 Annex 2",
                CheckedOn = new DateOnly(2026, 12, 13),
                IsVerified = true,
            },
            new Office
            {
                Id = new("77777777-7777-7777-7777-000000000027"),
                StepId = Step10AId,
                CityId = PasigCityId,
                SortOrder = 2,
                Name = "Bureau of Internal Revenue (BIR), Revenue District Office No. 43",
                Access = OfficeAccess.InPerson,
                Address = "Unit 504 & 506, 5th Floor, Estancia East Wing Building, Capitol Commons, Meralco Ave., Pasig City",
                Hours = "Mon-Fri, 8:00 AM-5:00 PM",
                Phone = "(02) 8898-4500",
                Email = "rdo_43css@bir.gov.ph",
                MapsUrl = "https://maps.app.goo.gl/sqahQ4Q2tV55AtsY9",
                Source = "BIR RMC No. 10-2025 Annex 2; BIR RMC No. 46-2025 Annex 2; BIR RR 7B CY 2026 Security Annex B",
                CheckedOn = new DateOnly(2026, 12, 13),
                IsVerified = true,
            },
            new Office
            {
                Id = new("77777777-7777-7777-7777-000000000028"),
                StepId = Step10BId,
                CityId = PasigCityId,
                SortOrder = 1,
                Name = "Bureau of Internal Revenue (BIR), Revenue District Office No. 43",
                Access = OfficeAccess.Online,
                Website = "https://orus.bir.gov.ph/",
                Hours = "24/7",
                Phone = "(02) 8898-4500",
                Email = "rdo_43css@bir.gov.ph",
                Source = "BIR ORUS; BIR RMC No. 10-2025 Annex 2",
                CheckedOn = new DateOnly(2026, 12, 13),
                IsVerified = true,
            },
            new Office
            {
                Id = new("77777777-7777-7777-7777-000000000029"),
                StepId = Step10BId,
                CityId = PasigCityId,
                SortOrder = 2,
                Name = "Bureau of Internal Revenue (BIR), Revenue District Office No. 43",
                Access = OfficeAccess.InPerson,
                Address = "Unit 504 & 506, 5th Floor, Estancia East Wing Building, Capitol Commons, Meralco Ave., Pasig City",
                Hours = "Mon-Fri, 8:00 AM-5:00 PM",
                Phone = "(02) 8898-4500",
                Email = "rdo_43css@bir.gov.ph",
                MapsUrl = "https://maps.app.goo.gl/sqahQ4Q2tV55AtsY9",
                Source = "BIR RMC No. 10-2025 Annex 2; BIR RMC No. 46-2025 Annex 2; BIR RR 7B CY 2026 Security Annex B",
                CheckedOn = new DateOnly(2026, 12, 13),
                IsVerified = true,
            });

        db.SaveChanges();
    }

    private static RoadmapRule Rule(Guid stepId, int sortOrder, string? businessType = null) =>
        new() { Id = Guid.NewGuid(), StepId = stepId, SortOrder = sortOrder, BusinessType = businessType, Effect = RoadmapRuleEffect.Include };

    private async Task<HttpClient> AuthenticatedClientAsync(string businessType = "Sole Proprietorship")
    {
        var user = Guid.NewGuid();
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", user.ToString());
        var body = $"{{\"businessType\":\"{businessType}\",\"categoryId\":\"{RetailId}\",\"registrationStatus\":\"Planning\"}}";
        var put = await client.PutAsync("/api/business-profile", new StringContent(body, Encoding.UTF8, "application/json"));
        Assert.Equal(HttpStatusCode.OK, put.StatusCode);
        return client;
    }

    [Fact]
    public async Task Step2_ReturnsUnverifiedGenericHallWithoutSanAntonioHours_AndVerifiedPasigFallbackContacts()
    {
        using var client = await AuthenticatedClientAsync();
        var response = await client.GetAsync("/api/roadmap/steps/2");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var step = JsonSerializer.Deserialize<StepDetailResponse>(await response.Content.ReadAsStringAsync(), JsonOptions)!;
        Assert.Equal(3, step.Offices.Count);

        var genericHall = step.Offices[0];
        Assert.False(genericHall.IsVerified);
        Assert.Null(genericHall.Hours);
        Assert.Equal("https://pasigcity.gov.ph/about-pasig-city/directory", genericHall.Website);

        var crio = step.Offices[1];
        Assert.True(crio.IsVerified);
        Assert.Contains("Barangay Affairs (CRIO)", crio.Name);
        Assert.Equal("(02) 8643-1111 local 1851", crio.Phone);
        Assert.Equal("crio-bao@pasigcity.gov.ph", crio.Email);
        Assert.Equal("https://maps.app.goo.gl/QbDeGZrUv2jTp7859", crio.MapsUrl);

        var lnb = step.Offices[2];
        Assert.True(lnb.IsVerified);
        Assert.Contains("Liga ng mga Barangay", lnb.Name);
        Assert.Equal("(02) 8643-1111 local 1762", lnb.Phone);
    }

    [Theory]
    [InlineData("Sole Proprietorship")]
    [InlineData("Corporation")]
    public async Task BirStep_ReturnsEstanciaEastWingMatchingMapPin(string businessType)
    {
        using var client = await AuthenticatedClientAsync(businessType);
        var response = await client.GetAsync("/api/roadmap/steps/3");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var step = JsonSerializer.Deserialize<StepDetailResponse>(await response.Content.ReadAsStringAsync(), JsonOptions)!;
        var inPerson = Assert.Single(step.Offices, o => o.Access == OfficeAccess.InPerson);
        Assert.True(inPerson.IsVerified);
        Assert.Equal("Unit 504 & 506, 5th Floor, Estancia East Wing Building, Capitol Commons, Meralco Ave., Pasig City", inPerson.Address);
        Assert.Equal("https://maps.app.goo.gl/sqahQ4Q2tV55AtsY9", inPerson.MapsUrl);
        Assert.Equal("(02) 8898-4500", inPerson.Phone);
        Assert.DoesNotContain("West Wing", inPerson.Address!, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Ask_ForKapitolyoBarangayHall_SendsVerifiedPasigFallbackContactsToModel()
    {
        using var client = await AuthenticatedClientAsync();
        _factory.OpenAI.Requests.Clear();
        _factory.OpenAI.Respond = () => FakeOpenAI.Stream(
            FakeOpenAI.Delta("Hindi nakalista ang eksaktong address ng Barangay Kapitolyo. Tumawag sa Pasig City Barangay Affairs (CRIO) sa (02) 8643-1111 local 1851."),
            FakeOpenAI.Completed(500, 40, 0));

        var response = await client.PostAsJsonAsync("/api/assistant/ask", new
        {
            question = "Saan mismo ang barangay hall ko at anong number ang tatawagan ko? Sa Kapitolyo ang negosyo ko.",
            stepNumber = 2,
        });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var sse = await response.Content.ReadAsStringAsync();
        Assert.Contains("(02) 8643-1111 local 1851", sse);

        var responsesCall = Assert.Single(_factory.OpenAI.Requests, r => r.Request.RequestUri!.AbsolutePath.EndsWith("/responses", StringComparison.Ordinal));
        Assert.Contains("Pasig City Barangay Affairs (CRIO)", responsesCall.Body);
        Assert.Contains("(02) 8643-1111 local 1851", responsesCall.Body);
        Assert.Contains("crio-bao@pasigcity.gov.ph", responsesCall.Body);
        Assert.Contains("(02) 8643-1111 local 1762", responsesCall.Body);
        Assert.Contains("https://pasigcity.gov.ph/about-pasig-city/directory", responsesCall.Body);
        Assert.Contains("Estancia East Wing Building", responsesCall.Body);
        Assert.DoesNotContain("West Wing", responsesCall.Body);
        Assert.DoesNotContain("Monday to Thursday, 7:00 AM to 6:00 PM (closed Fridays", responsesCall.Body);
    }
}
