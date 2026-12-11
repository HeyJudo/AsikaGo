using System.Text.RegularExpressions;
using AsikaGo.Api.Data.Migrations;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using Xunit;

namespace AsikaGo.Tests;

public class AddRequirementAllowsPhotoMigrationTests
{
    [Fact]
    public void Up_DefaultsToTrue_AndTurnsPhotosOffForOnlyTheElevenItemsWithNoPaper()
    {
        var operations = new AddRequirementAllowsPhoto().UpOperations;
        var column = Assert.IsType<AddColumnOperation>(operations[0]);
        Assert.Equal(("requirements", "allows_photo", true), (column.Table, column.Name, column.DefaultValue));

        var sql = Assert.IsType<SqlOperation>(operations[1]).Sql;
        Assert.StartsWith("UPDATE requirements SET allows_photo = false WHERE id IN (", sql);
        Assert.Equal(2, operations.Count);

        // Look the ids up in the seed, so a wrong id shows up as a wrong name.
        using var stream = typeof(SeedPasigKnowledgeBase).Assembly
            .GetManifestResourceStream("seed/001_pasig_knowledge_base.sql");
        var seed = new StreamReader(stream!).ReadToEnd();
        var names = Regex.Matches(sql, "'(55555555-[0-9a-f-]+)'")
            .Select(id => Regex.Match(seed, $@"\('{id.Groups[1].Value}', '[0-9a-f-]+', '([^']+)'").Groups[1].Value);

        Assert.Equal(
            [
                "Filipino citizen, at least 18 years old",
                "2 or 3 business names",
                "Email address and mobile number",
                "Registration fee",
                "Company name",
                "SEC registration fee",
                "Space use fee",
                "Business plate fee",
                "Fire Safety Inspection Fee",
                "Documentary stamp tax",
                "Documentary stamp tax",
            ], names);
    }
}
