using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AsikaGo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddRequirementNotApplicable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "may_not_apply",
                table: "requirements",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "not_applicable_reason",
                table: "requirement_progress",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            // D35: only documents the knowledge base already calls conditional ("only if...", or the
            // conditional fire step). "If your business..." items stay out of the counts anyway (D28).
            migrationBuilder.Sql("""
                UPDATE requirements SET may_not_apply = true WHERE id IN (
                    '55555555-5555-5555-5555-00000001b004', -- Treasurer's Affidavit, "if they apply to you"
                    '55555555-5555-5555-5555-000000003003', -- Authorization letter or SPA, "only if someone else applies"
                    '55555555-5555-5555-5555-000000003005', -- Occupancy Permit, "only if built after 2020"
                    '55555555-5555-5555-5555-000000003006', -- Certificate of No Objection, "if inside a condominium"
                    '55555555-5555-5555-5555-000000004001', -- Fire Safety Inspection Fee (step 4: only if newly built or renovated)
                    '55555555-5555-5555-5555-000000004002', -- Fire safety inspection application form (step 4)
                    '55555555-5555-5555-5555-000000004003', -- Endorsement from the Office of the Building Official (step 4)
                    '55555555-5555-5555-5555-000000004004', -- Certificate of Completion (step 4)
                    '55555555-5555-5555-5555-000000004005', -- Certificate of Occupancy fee assessment (step 4)
                    '55555555-5555-5555-5555-000000005006', -- FSIC for Occupancy, "only if newly built or renovated"
                    '55555555-5555-5555-5555-000000005010', -- Authorization letter and ID, "only if someone else applies"
                    '55555555-5555-5555-5555-000000008006', -- CENRO environmental clearance, "only if your business makes waste..."
                    '55555555-5555-5555-5555-000000009003', -- CENRO clearance, "ask CENRO if your business needs one"
                    '55555555-5555-5555-5555-00000010a003', -- DTI certificate (BIR), "only if you use a business name"
                    '55555555-5555-5555-5555-00000010a007', -- SPA and IDs (BIR 1901), "only if someone else applies"
                    '55555555-5555-5555-5555-00000010a008', -- Work visa or AEP (BIR 1901), "only if you are a foreign national"
                    '55555555-5555-5555-5555-00000010a009', -- BMBE certificate (BIR 1901)
                    '55555555-5555-5555-5555-00000010a010', -- Tax-exempt proof (BIR 1901)
                    '55555555-5555-5555-5555-00000010a011', -- Franchise documents (BIR 1901)
                    '55555555-5555-5555-5555-00000010b010', -- SPA and IDs (BIR 1903)
                    '55555555-5555-5555-5555-00000010b011', -- Work visa or AEP (BIR 1903)
                    '55555555-5555-5555-5555-00000010b012', -- BMBE certificate (BIR 1903)
                    '55555555-5555-5555-5555-00000010b013', -- Tax-exempt proof (BIR 1903)
                    '55555555-5555-5555-5555-00000010b014'  -- Franchise documents (BIR 1903)
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "may_not_apply",
                table: "requirements");

            migrationBuilder.DropColumn(
                name: "not_applicable_reason",
                table: "requirement_progress");
        }
    }
}
