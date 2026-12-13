using System.Text.RegularExpressions;
using AsikaGo.Api.Data.Migrations;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using Xunit;

namespace AsikaGo.Tests;

public class UpdateTrustedPasigOfficesMigrationTests
{
    private const string BarangayGenericId = "77777777-7777-7777-7777-000000000003";
    private const string CrioId = "77777777-7777-7777-7777-000000000030";
    private const string LnbId = "77777777-7777-7777-7777-000000000031";
    private const string Bir10AOnlineId = "77777777-7777-7777-7777-000000000026";
    private const string Bir10AInPersonId = "77777777-7777-7777-7777-000000000027";
    private const string Bir10BOnlineId = "77777777-7777-7777-7777-000000000028";
    private const string Bir10BInPersonId = "77777777-7777-7777-7777-000000000029";

    private static string ReadOfficesSeedSql()
    {
        using var stream = typeof(AddPasigOffices).Assembly
            .GetManifestResourceStream("seed/002_pasig_offices.sql");
        Assert.NotNull(stream);
        return new StreamReader(stream).ReadToEnd();
    }

    [Fact]
    public void Up_IsDataOnly_AndFixesBirWingAndBarangayFallbackContacts()
    {
        var operations = new UpdateTrustedPasigOffices().UpOperations;
        Assert.Equal(4, operations.Count);
        var sqls = operations.Select(op => Assert.IsType<SqlOperation>(op).Sql).ToArray();

        // 1. Generic Step 2 barangay hall clears San Antonio-only hours and links the official Pasig directory.
        Assert.Contains($"WHERE id = '{BarangayGenericId}'", sqls[0]);
        Assert.Contains("hours = NULL", sqls[0]);
        Assert.Contains("https://pasigcity.gov.ph/about-pasig-city/directory", sqls[0]);
        Assert.Contains("is_verified = false", sqls[0]);
        Assert.DoesNotContain("Monday to Thursday", sqls[0]);

        // 2. Step 2 inserts verified CRIO (Barangay Affairs) and Liga ng mga Barangay (LNB) Pasig fallback rows.
        Assert.Contains("INSERT INTO offices", sqls[1]);
        Assert.Contains(CrioId, sqls[1]);
        Assert.Contains("(02) 8643-1111 local 1851", sqls[1]);
        Assert.Contains("crio-bao@pasigcity.gov.ph", sqls[1]);
        Assert.Contains(LnbId, sqls[1]);
        Assert.Contains("(02) 8643-1111 local 1762", sqls[1]);
        Assert.Contains("'2026-12-13', true", sqls[1]);

        // 3. BIR RDO 43 InPerson rows (10A & 10B) match East Wing on both card and linked Google Maps pin.
        Assert.Contains(Bir10AInPersonId, sqls[2]);
        Assert.Contains(Bir10BInPersonId, sqls[2]);
        Assert.Contains("Unit 504 & 506, 5th Floor, Estancia East Wing Building, Capitol Commons, Meralco Ave., Pasig City", sqls[2]);
        Assert.Contains("https://maps.app.goo.gl/sqahQ4Q2tV55AtsY9", sqls[2]);
        Assert.Contains("(02) 8898-4500", sqls[2]);
        Assert.Contains("rdo_43css@bir.gov.ph", sqls[2]);
        Assert.Contains("RMC%20No.%2010-2025", sqls[2]);
        Assert.DoesNotContain("West Wing", sqls[2]);

        // 4. BIR RDO 43 Online rows update source & checked_on.
        Assert.Contains(Bir10AOnlineId, sqls[3]);
        Assert.Contains(Bir10BOnlineId, sqls[3]);
        Assert.Contains("checked_on = '2026-12-13'", sqls[3]);

        // Verify all updated IDs exist in the original offices seed SQL and new IDs do not collide.
        var seed = ReadOfficesSeedSql();
        foreach (var existingId in new[] { BarangayGenericId, Bir10AOnlineId, Bir10AInPersonId, Bir10BOnlineId, Bir10BInPersonId })
            Assert.Contains($"'{existingId}'", seed);
        Assert.DoesNotContain($"'{CrioId}'", seed);
        Assert.DoesNotContain($"'{LnbId}'", seed);

        // Seed file itself must remain untouched (data updates ship via migration only).
        Assert.Contains("5/F Estancia West Wing Offices", seed);
    }

    [Fact]
    public void Down_IsDataOnly_AndReversesEveryChange()
    {
        var operations = new UpdateTrustedPasigOffices().DownOperations;
        Assert.Equal(4, operations.Count);
        var sqls = operations.Select(op => Assert.IsType<SqlOperation>(op).Sql).ToArray();

        Assert.Contains("DELETE FROM offices", sqls[0]);
        Assert.Contains(CrioId, sqls[0]);
        Assert.Contains(LnbId, sqls[0]);

        Assert.Contains($"WHERE id = '{BarangayGenericId}'", sqls[1]);
        Assert.Contains("Monday to Thursday, 7:00 AM to 6:00 PM", sqls[1]);
        Assert.Contains("checked_on = '2026-10-21'", sqls[1]);

        Assert.Contains(Bir10AInPersonId, sqls[2]);
        Assert.Contains(Bir10BInPersonId, sqls[2]);
        Assert.Contains("5/F Estancia West Wing Offices", sqls[2]);

        Assert.Contains(Bir10AOnlineId, sqls[3]);
        Assert.Contains(Bir10BOnlineId, sqls[3]);
        Assert.Contains("checked_on = '2026-10-21'", sqls[3]);

        // Ensure every GUID literal in Up/Down is valid.
        var allGuids = Regex.Matches(string.Join('\n', sqls), "'([0-9a-f-]{36})'")
            .Select(m => m.Groups[1].Value);
        Assert.All(allGuids, g => Assert.True(Guid.TryParse(g, out _)));
    }
}
