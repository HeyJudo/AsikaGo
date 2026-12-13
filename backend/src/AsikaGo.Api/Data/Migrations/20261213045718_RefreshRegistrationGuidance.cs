using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AsikaGo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class RefreshRegistrationGuidance : Migration
    {
        // AB#165. See docs/research/fees-and-online-sellers.md. Replace only the
        // affected action so unrelated edits and line endings survive rollback.
        private static readonly (string Step, string Before, string After)[] Actions =
        [
            ("01a", "Go to the DTI BNRS (Business Name Registration System) website.",
                "If you trade under a name other than your true name, register it with DTI through BNRS (Business Name Registration System)."),
            ("01b", "Pay the fee online.",
                "For regular eSPARC processing, expect an email on review status within 7 working days. This is not final approval. Pay the amount on the SEC Payment Assessment Form."),
            ("003", "Wait 3 to 7 working days.",
                "Confirm the online fee and wait with CPDO. In person, the city charter lists ₱725 for new business conformance. Complex reviews may add 1 to 3 working days."),
            ("005", "Wait while they check your papers. This takes about 5 to 10 minutes.",
                "Allow about 30 minutes for BPLD to receive and review complete papers on a regular day. There is no BPLD fee for this review."),
            ("006", "Get your printed Tax Order of Payment at the releasing counter. This takes about 20 to 30 minutes.",
                "Collect your free Tax Order of Payment at the releasing counter. Allow 60 minutes for preparation, approval and release. Steps 5 and 6 together take about 90 minutes on regular days, longer in renewal season. Payment and other permits come later."),
            ("009", "Sign and claim your permit and sticker.",
                "Sign and claim your permit and sticker. BPLD lists 75 minutes for permit issuance on regular days with complete papers. Allow longer in renewal season."),
            ("10a", BirBefore, BirAfter),
            ("10b", BirBefore, BirAfter),
        ];

        private const string BirBefore = "Wait for an email about your application. This takes 1 to 3 days.";
        private const string BirAfter = "Allow up to 3 working days for RDO approval through ORUS. BIR stopped collecting the annual registration fee on January 22, 2024 (RMC 14-2024).";

        private const string HealthBefore = "This is already in your Tax Order of Payment. Pay ₱50 more if your check-up was not done at the Pasig One Stop Shop Clinic (5th floor).";
        private const string HealthAfter = "Check your Tax Order of Payment to avoid paying twice. Add ₱50 for validation if your laboratory tests were done outside the Pasig One Stop Shop Clinic. Allow 15 minutes for the ID after medical validation. Bulk claims may take longer.";
        private static readonly (string Requirement, string Before, string After)[] Details =
        [
            ("01b003", "Download, sign, and upload it.",
                "Download, sign, and upload it. The standard filing fee is 0.2% of partnership capital, at least ₱2,000 before any discount. This is only part of the SEC assessment. Use the Payment Assessment Form for the total."),
            ("008002", HealthBefore, HealthAfter),
            ("008003", HealthBefore, HealthAfter),
            ("008004", HealthBefore, HealthAfter),
            ("008006", "The fee is already in your Tax Order of Payment.",
                "Check your Tax Order of Payment and confirm any separate charge with CENRO."),
        ];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO source_references (id, name, url, date_verified) VALUES
                ('33333333-3333-3333-3333-000000000013',
                 'BIR RR 15-2024: Businesses must register with BIR on or before starting business, including online sellers using social media or marketplaces even without a physical store.',
                 'https://bir-cdn.bir.gov.ph/BIR/pdf/RR%2015-2024%282%29.pdf', DATE '2026-12-13');
                """);
            foreach (var (step, before, after) in Actions)
                ReplaceAction(migrationBuilder, step, before, after);
            foreach (var (requirement, before, after) in Details)
                ReplaceDetail(migrationBuilder, requirement, before, after);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var (step, before, after) in Actions)
                ReplaceAction(migrationBuilder, step, after, before);
            foreach (var (requirement, before, after) in Details)
                ReplaceDetail(migrationBuilder, requirement, after, before);
            migrationBuilder.Sql("DELETE FROM source_references WHERE id = '33333333-3333-3333-3333-000000000013';");
        }

        private static void ReplaceAction(MigrationBuilder migrationBuilder, string step, string from, string to) =>
            migrationBuilder.Sql($"""
                UPDATE registration_steps SET actions = replace(actions, '{from.Replace("'", "''")}', '{to.Replace("'", "''")}')
                WHERE id = '44444444-4444-4444-4444-000000000{step}';
                """);

        private static void ReplaceDetail(MigrationBuilder migrationBuilder, string requirement, string from, string to) =>
            migrationBuilder.Sql($"""
                UPDATE requirements SET description = replace(description, '{from.Replace("'", "''")}', '{to.Replace("'", "''")}')
                WHERE id = '55555555-5555-5555-5555-000000{requirement}';
                """);
    }
}
