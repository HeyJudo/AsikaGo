using System.Text.RegularExpressions;
using AsikaGo.Api.Data.Migrations;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using Xunit;

namespace AsikaGo.Tests;

// D35: only documents that the knowledge base already calls conditional can be marked as not applying.
public class AddRequirementNotApplicableMigrationTests
{
    const string Step4 = "44444444-4444-4444-4444-000000000004"; // condition note: "Only if your place is newly built or renovated."

    [Fact]
    public void Up_AddsTheColumns_AndFlagsOnlyConditionalDocuments()
    {
        var operations = new AddRequirementNotApplicable().UpOperations;

        var flag = operations.OfType<AddColumnOperation>().Single(c => c.Name == "may_not_apply");
        Assert.Equal(("requirements", false, false), (flag.Table, flag.DefaultValue, flag.IsNullable));
        var reason = operations.OfType<AddColumnOperation>().Single(c => c.Name == "not_applicable_reason");
        Assert.Equal(("requirement_progress", 200, true), (reason.Table, reason.MaxLength, reason.IsNullable));

        var sql = Assert.Single(operations.OfType<SqlOperation>()).Sql;
        Assert.StartsWith("UPDATE requirements SET may_not_apply = true WHERE id IN (", sql);

        using var stream = typeof(SeedPasigKnowledgeBase).Assembly
            .GetManifestResourceStream("seed/001_pasig_knowledge_base.sql");
        var seed = new StreamReader(stream!).ReadToEnd();
        var step4 = string.Join("\n", new AlignFireAndBarangayRequirements().UpOperations.OfType<SqlOperation>().Select(o => o.Sql));

        var ids = Regex.Matches(sql, "'(55555555-[0-9a-f-]+)'").Select(m => m.Groups[1].Value).ToList();
        Assert.Equal(24, ids.Count);
        Assert.Equal(ids.Count, ids.Distinct().Count());
        foreach (var id in ids)
        {
            var row = Regex.Match(seed + step4, $@"\('{id}', '([0-9a-f-]+)', '((?:[^']|'')+)', ('(?:[^']|'')*'|NULL)");
            Assert.True(row.Success, $"{id} is not a seeded requirement");
            var (stepId, name, description) = (row.Groups[1].Value, row.Groups[2].Value, row.Groups[3].Value);

            // "If your business..." items already stay out of the counts until checked (D28).
            Assert.DoesNotMatch("^If your business", name);
            Assert.True(stepId == Step4 || Regex.IsMatch(description, @"\b[Ii]f\b"),
                $"{name}: neither its text nor its step says it is conditional");
        }

        // The fee and the four BFP charter papers of the conditional fire step can all be skipped.
        Assert.Equal(5, ids.Count(id => Regex.IsMatch(seed + step4, $@"\('{id}', '{Step4}'")));
    }

    [Fact]
    public void Down_DropsBothColumns()
    {
        var dropped = new AddRequirementNotApplicable().DownOperations
            .Select(o => Assert.IsType<DropColumnOperation>(o))
            .Select(o => (o.Table, o.Name));
        Assert.Equal([("requirements", "may_not_apply"), ("requirement_progress", "not_applicable_reason")], dropped);
    }
}
