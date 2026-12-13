using System.Text.Json;
using System.Text.RegularExpressions;
using AsikaGo.Api.Data;
using AsikaGo.Api.Data.Entities;
using AsikaGo.Api.Data.Migrations;
using AsikaGo.Api.Features.Roadmap;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using Microsoft.Extensions.DependencyInjection;

namespace AsikaGo.Tests;

public class RegistrationGuidanceTests
{
    [Theory]
    [InlineData("Sole Proprietorship", "Retail", "1901", "1903")]
    [InlineData("Partnership", "Food and Beverage", "1903", "1901")]
    [InlineData("Corporation", "Services", "1903", "1901")]
    public async Task Guest_DocumentsAndAskUseOnlyApplicableFormsAndSourcedGuidance(
        string type, string category, string form, string otherForm)
    {
        await using var factory = new AssistantFactory();
        using var client = factory.CreateClient();
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        LoadGuidance(db);
        var saved = await client.PutAsJsonAsync("/api/business-profile", new
        {
            businessType = type,
            categoryId = db.BusinessCategories.Single(c => c.Name == category).Id,
            registrationStatus = "Started",
        });
        saved.EnsureSuccessStatusCode();

        var documents = await client.GetFromJsonAsync<JsonElement>("/api/roadmap/documents");
        var downloads = documents.GetProperty("steps").EnumerateArray()
            .SelectMany(s => s.GetProperty("requirements").EnumerateArray())
            .Where(r => r.GetProperty("formUrl").ValueKind == JsonValueKind.String).ToArray();
        Assert.Equal(2, downloads.Length);
        Assert.Equal("Unified Business Application Form", downloads[0].GetProperty("name").GetString());
        Assert.Equal($"BIR Form {form}", downloads[1].GetProperty("name").GetString());

        factory.OpenAI.Respond = () => FakeOpenAI.Stream(FakeOpenAI.Delta("OK"), FakeOpenAI.Completed(100, 2, 0));
        var response = await client.PostAsJsonAsync("/api/assistant/ask", new
        {
            question = "Step 5 form? Must online sellers register? Total cost and time?",
            stepNumber = 5,
        });
        response.EnsureSuccessStatusCode();
        var body = factory.OpenAI.Requests.Single(r => r.Request.RequestUri!.AbsolutePath == "/v1/responses").Body;
        using var json = JsonDocument.Parse(body);
        var input = json.RootElement.GetProperty("input");
        var instructions = input[0].GetProperty("content").GetString()!;
        Assert.Contains("Official form PDF", instructions);
        Assert.Contains("Cite its BIR regulation", instructions);
        Assert.Contains("subtotal", instructions);
        // S7-UX-15: plain, short answers without Markdown symbols, with room for the cost breakdown.
        Assert.Contains("No Markdown", instructions);
        Assert.Contains("first one or two sentences", instructions);
        Assert.Contains("600 characters", instructions);
        var context = input[1].GetProperty("content").GetString()!;
        foreach (var (number, download) in new[] { (5, downloads[0]), (10, downloads[1]) })
        {
            var step = await client.GetFromJsonAsync<JsonElement>($"/api/roadmap/steps/{number}");
            var row = Assert.Single(step.GetProperty("requirements").EnumerateArray(),
                r => r.GetProperty("formUrl").ValueKind == JsonValueKind.String);
            var url = row.GetProperty("source").GetProperty("url").GetString()!;
            Assert.Equal(url, row.GetProperty("formUrl").GetString());
            Assert.Equal(url, download.GetProperty("formUrl").GetString());
            Assert.Contains($"Official form PDF: {url}", context);
        }
        Assert.DoesNotContain(otherForm, context);
        Assert.Contains("BIR RR 15-2024", context);
        Assert.Contains("online sellers", context);
        Assert.Contains("https://bir-cdn.bir.gov.ph/BIR/pdf/RR%2015-2024%282%29.pdf", context);
        Assert.Contains("checked 2026-12-13", context);
        Assert.Contains("₱30 documentary stamp tax", context);
        Assert.Contains("RMC 14-2024", context);
        Assert.Contains("3 working days for RDO approval", context);
        Assert.Contains("90 minutes", context);
        Assert.Contains("75 minutes", context);
        Assert.Contains("15 minutes for the ID", context);
        Assert.Contains("₱725", context);
        Assert.Contains("₱70", context);
        Assert.Contains("₱50", context);
        Assert.DoesNotContain("₱12.10", context);
        Assert.DoesNotContain("₱220", context);
        Assert.DoesNotContain("15%", context);
        Assert.DoesNotContain("10%", context);
        Assert.DoesNotContain("3 to 7 working days", context);
        Assert.Equal(type == "Partnership", context.Contains("0.2% of partnership capital, at least ₱2,000"));
        Assert.Equal(type == "Sole Proprietorship", context.Contains("Barangay ₱200"));
        Assert.Equal(type != "Sole Proprietorship", context.Contains("7 working days"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("https://example.org/form.pdf")]
    [InlineData("http://assets.pasigcity.gov.ph/form.pdf")]
    [InlineData("https://assets.pasigcity.gov.ph/index.html")]
    public void FormWithoutOfficialPdf_HasNoDownload(string? url)
    {
        var source = url is null ? null : new SourceResponse("Form", url, new DateOnly(2026, 12, 13));
        var row = new RequirementResponse(new("55555555-5555-5555-5555-000000005002"),
            "Unified Business Application Form", null, null, source, false, true);
        Assert.Null(row.FormUrl);
    }

    // EF InMemory cannot execute PostgreSQL. Project the embedded Pasig tuples and
    // migration's literal replacements into it, checking every target against the seed.
    private static void LoadGuidance(AppDbContext db)
    {
        var seed = Assert.IsType<SqlOperation>(Assert.Single(new SeedPasigKnowledgeBase().UpOperations)).Sql;
        var migration = new RefreshRegistrationGuidance();
        var sql = migration.UpOperations.Select(op => Assert.IsType<SqlOperation>(op).Sql).ToArray();
        Assert.StartsWith("INSERT INTO source_references", sql[0]);
        foreach (var fields in Regex.Matches(seed + "\n" + sql[0], @"(?m)^ *\('([3-6])\1{7}-.*?\)[,;]\r?$",
                     RegexOptions.Singleline).Select(m => Values(m.Value)))
        {
            var id = Guid.Parse(fields[0]);
            switch (fields[0][0])
            {
                case '3':
                    db.SourceReferences.Add(new SourceReference { Id = id, Name = fields[1], Url = fields[2],
                        DateVerified = DateOnly.ParseExact(fields[3], "yyyy-MM-dd") });
                    break;
                case '4':
                    db.RegistrationSteps.Add(new RegistrationStep { Id = id, Name = fields[1], Agency = fields[2],
                        Description = fields[3], Actions = fields[4], ConditionNote = fields[5] == "NULL" ? null : fields[5] });
                    break;
                case '5':
                    db.Requirements.Add(new Requirement { Id = id, StepId = Guid.Parse(fields[1]), Name = fields[2],
                        Description = fields[3] == "NULL" ? null : fields[3], SourceId = Guid.Parse(fields[4]) });
                    break;
                case '6':
                    db.RoadmapRules.Add(new RoadmapRule { Id = id, CategoryId = Guid.TryParse(fields[1], out var c) ? c : null,
                        BusinessType = fields[3] == "NULL" ? null : fields[3], StepId = Guid.Parse(fields[4]),
                        RequirementId = Guid.TryParse(fields[5], out var r) ? r : null,
                        Effect = Enum.Parse<RoadmapRuleEffect>(fields[6]), SortOrder = int.Parse(fields[7]) });
                    break;
            }
        }
        foreach (var update in sql.Skip(1))
        {
            var fields = Values(update);
            var id = Guid.Parse(fields[2]);
            if (update.StartsWith("UPDATE registration_steps SET actions = replace", StringComparison.Ordinal))
            {
                var step = db.RegistrationSteps.Find(id)!;
                Assert.Contains(fields[0], step.Actions);
                step.Actions = step.Actions.Replace(fields[0], fields[1]);
            }
            else
            {
                Assert.StartsWith("UPDATE requirements SET description = replace", update);
                var requirement = db.Requirements.Find(id)!;
                Assert.Contains(fields[0], requirement.Description);
                requirement.Description = requirement.Description!.Replace(fields[0], fields[1]);
            }
            Assert.Contains(migration.DownOperations.Cast<SqlOperation>(),
                op => Values(op.Sql).SequenceEqual(new[] { fields[1], fields[0], fields[2] }));
        }
        db.SaveChanges();
    }

    private static string[] Values(string sql) =>
        Regex.Matches(sql, @"'(?:[^']|'')*'|NULL|\d+").Select(m => m.Value.Trim('\'').Replace("''", "'")).ToArray();
}
