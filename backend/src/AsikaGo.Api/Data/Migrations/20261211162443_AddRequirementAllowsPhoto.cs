using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AsikaGo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddRequirementAllowsPhoto : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "allows_photo",
                table: "requirements",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            // D32. Not in the seed file: an older migration runs it before this column exists.
            migrationBuilder.Sql("""
                UPDATE requirements SET allows_photo = false WHERE id IN (
                    '55555555-5555-5555-5555-00000001a001', -- Filipino citizen, at least 18 years old
                    '55555555-5555-5555-5555-00000001a003', -- 2 or 3 business names
                    '55555555-5555-5555-5555-00000001a004', -- Email address and mobile number
                    '55555555-5555-5555-5555-00000001a005', -- Registration fee (DTI)
                    '55555555-5555-5555-5555-00000001b001', -- Company name
                    '55555555-5555-5555-5555-00000001b006', -- SEC registration fee
                    '55555555-5555-5555-5555-000000002005', -- Space use fee
                    '55555555-5555-5555-5555-000000002006', -- Business plate fee
                    '55555555-5555-5555-5555-000000004001', -- Fire Safety Inspection Fee
                    '55555555-5555-5555-5555-00000010a006', -- Documentary stamp tax (BIR Form 1901)
                    '55555555-5555-5555-5555-00000010b009'  -- Documentary stamp tax (BIR Form 1903)
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "allows_photo",
                table: "requirements");
        }
    }
}
