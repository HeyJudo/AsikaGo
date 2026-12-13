using System.Text.RegularExpressions;
using AsikaGo.Api.Data.Migrations;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using Xunit;

namespace AsikaGo.Tests;

// AB#164. Step 4 lists what BFP's Citizen's Charter asks for an FSIC for Certificate of Occupancy.
// Step 2 keeps Barangay San Antonio's own items as "If your business is in Barangay San Antonio" examples.
public class AlignFireAndBarangayRequirementsMigrationTests
{
    const string Step2 = "44444444-4444-4444-4444-000000000002";
    const string Step4 = "44444444-4444-4444-4444-000000000004";
    const string BfpCharter = "33333333-3333-3333-3333-000000000013";
    const string SomeBusinesses = "If your business"; // D28: not counted until checked

    static string Up() => string.Join("\n", new AlignFireAndBarangayRequirements().UpOperations
        .Select(o => Assert.IsType<SqlOperation>(o).Sql));

    static string Down() => string.Join("\n", new AlignFireAndBarangayRequirements().DownOperations
        .Select(o => Assert.IsType<SqlOperation>(o).Sql));

    static string Seed()
    {
        using var stream = typeof(SeedPasigKnowledgeBase).Assembly
            .GetManifestResourceStream("seed/001_pasig_knowledge_base.sql");
        return new StreamReader(stream!).ReadToEnd();
    }

    static string Unquote(string sql) => sql.Replace("''", "'");

    // (id, name, source) of every requirement the SQL inserts for a step
    static List<(string Id, string Name, string Source)> Inserted(string sql, string stepId) =>
        Regex.Matches(sql, $@"\('(55555555-[0-9a-f-]+)', '{stepId}', '((?:[^']|'')+)', (?:'(?:[^']|'')*'|NULL), '([0-9a-f-]+)'\)")
            .Select(m => (m.Groups[1].Value, Unquote(m.Groups[2].Value), m.Groups[3].Value))
            .ToList();

    // id -> new name, from "UPDATE requirements SET name = ..."
    static Dictionary<string, string> Renamed(string sql) =>
        Regex.Matches(sql, @"UPDATE requirements SET name = '((?:[^']|'')+)'[^;]*WHERE id = '(55555555-[0-9a-f-]+)';")
            .ToDictionary(m => m.Groups[2].Value, m => Unquote(m.Groups[1].Value));

    [Fact]
    public void Up_Step4ListsTheCharterDocuments_SoReadyNeverMeansNothingPrepared()
    {
        var sql = Up();
        var docs = Inserted(sql, Step4);

        Assert.Equal(
            [
                "Fire safety inspection application form",
                "Endorsement from the Office of the Building Official",
                "Certificate of Completion",
                "Certified true copy of your Certificate of Occupancy fee assessment",
                "If your business place was built differently from its approved plans: an as-built plan, with your building permit.",
                "If your business place must have a wet standpipe, an automatic fire suppression system, or an automatic fire alarm: a Fire Safety Compliance and Commissioning Report (FSCCR) from your contractor.",
            ],
            docs.Select(d => d.Name));
        Assert.All(docs, d => Assert.Equal(BfpCharter, d.Source));

        // Four papers count toward the step total (D28): with the fee, 0 of 5 ready, not 0 of 1.
        var standard = docs.Count(d => !d.Name.StartsWith(SomeBusinesses)) + 1;
        Assert.Equal(5, standard);

        Assert.Contains("'https://bfp.gov.ph/wp-content/uploads/2024/05/Citizens-Charter-2022.pdf', DATE '2026-12-13'", sql);
        Assert.Contains(
            "UPDATE requirements SET description = 'The fee is 15% of all fees charged by the city. The lowest fee is ₱500. If the city''s fees are zero, this fee is zero.', " +
            $"source_id = '{BfpCharter}' WHERE id = '55555555-5555-5555-5555-000000004001';", sql);
        Assert.DoesNotContain("Ask BFP Pasig for the full list", sql);
    }

    [Fact]
    public void Up_EveryNewStep4DocumentHasAnIncludeRuleInChecklistOrder()
    {
        var sql = Up();
        var rules = Regex.Matches(sql, $@"\('66666666-[0-9a-f-]+', NULL, NULL, NULL, '{Step4}', '(55555555-[0-9a-f-]+)', 'Include', (\d+)\)")
            .Select(m => (Id: m.Groups[1].Value, Order: int.Parse(m.Groups[2].Value)))
            .ToList();

        Assert.Equal(Inserted(sql, Step4).Select(d => d.Id), rules.Select(r => r.Id));
        Assert.Equal([1, 2, 3, 4, 6, 7], rules.Select(r => r.Order));
        Assert.Contains("UPDATE roadmap_rules SET sort_order = 5 WHERE id = '66666666-6666-6666-6666-000000000050';", sql);
    }

    [Fact]
    public void Up_HomeStoreSeesNoBuildingAdministratorOrInsuranceAsRequired()
    {
        var sql = Up();
        var renamed = Renamed(sql);

        // Barangay San Antonio's own items become examples for that barangay (D28: "If your business..." items).
        Assert.Equal(
            ["55555555-5555-5555-5555-000000002001", "55555555-5555-5555-5555-000000002004",
             "55555555-5555-5555-5555-000000002005", "55555555-5555-5555-5555-000000002006"],
            renamed.Keys);
        Assert.All(renamed.Values, name =>
        {
            Assert.StartsWith("If your business is in Barangay San Antonio: ", name);
            Assert.StartsWith(SomeBusinesses, name);
        });
        Assert.Contains("building administrator", renamed["55555555-5555-5555-5555-000000002001"]);
        Assert.Contains("insurance", renamed["55555555-5555-5555-5555-000000002004"]);

        // The papers left in the standard list mention neither.
        var seed = Seed();
        foreach (var id in new[] { "55555555-5555-5555-5555-000000002002", "55555555-5555-5555-5555-000000002003" })
        {
            var row = Regex.Match(seed, $@"\('{id}', '{Step2}', '[^\n]*").Value;
            Assert.NotEmpty(row);
            Assert.DoesNotContain("insurance", row, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("administrator", row, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain(id, renamed.Keys);
        }

        var actions = Regex.Match(sql, $@"UPDATE registration_steps SET actions = '((?:[^']|'')+)' WHERE id = '{Step2}';").Groups[1].Value;
        Assert.StartsWith("Ask your barangay hall for its list of requirements.", Unquote(actions));
        Assert.DoesNotContain("insurance", actions);
        Assert.DoesNotContain("plate", actions);

        Assert.Contains("UPDATE source_references SET name = 'Example list from Barangay San Antonio, Pasig' WHERE id = '33333333-3333-3333-3333-000000000003';", sql);
    }

    [Fact]
    public void Down_RestoresTheSeedTextAndRemovesTheNewRows()
    {
        var sql = Down();
        var seed = Seed();

        foreach (var (id, name) in Renamed(sql))
            Assert.Contains($"('{id}', '{Step2}', '{name.Replace("'", "''")}', ", seed);

        Assert.Contains("Ask BFP Pasig for the full list of documents.", sql);
        Assert.Contains("Prepare copies of your DTI or SEC papers, lease contract, and insurance.", sql);
        Assert.Contains("'Barangay Requirements based on San Antonio, Pasig (confirmed by AsikaGo research, Oct 5, 2026)'", sql);
        Assert.Contains("UPDATE roadmap_rules SET sort_order = 1 WHERE id = '66666666-6666-6666-6666-000000000050';", sql);

        // Rules first, then requirements, then the source (foreign key order).
        var deletes = Regex.Matches(sql, @"DELETE FROM (\w+)").Select(m => m.Groups[1].Value);
        Assert.Equal(["requirement_progress", "roadmap_rules", "requirements", "source_references"], deletes);
    }
}
