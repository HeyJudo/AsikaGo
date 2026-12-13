using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AsikaGo.Api.Data.Migrations
{
    /// <summary>
    /// AB#164. Step 4 (FSIC for Occupancy) lists the documents in BFP's Citizen's Charter instead of only a fee.
    /// Step 2 (barangay clearance) keeps Barangay San Antonio's own items, but as "If your business is in
    /// Barangay San Antonio" examples, so a home store is not told to bring building administrator papers
    /// or insurance. Research: docs/research/requirements-pasig.md (checked 2026-12-13).
    /// Data only, so the model snapshot does not change. The seed file stays as it was (D6: it is history).
    /// </summary>
    public partial class AlignFireAndBarangayRequirements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO source_references (id, name, url, date_verified) VALUES
                  ('33333333-3333-3333-3333-000000000014', 'BFP (Bureau of Fire Protection) Citizen''s Charter, checklist for an FSIC for Certificate of Occupancy', 'https://bfp.gov.ph/wp-content/uploads/2024/05/Citizens-Charter-2022.pdf', DATE '2026-12-13');
                """);

            migrationBuilder.Sql("""
                INSERT INTO requirements (id, step_id, name, description, source_id) VALUES
                  ('55555555-5555-5555-5555-000000004002', '44444444-4444-4444-4444-000000000004', 'Fire safety inspection application form', 'The BFP application form for a Fire Safety Inspection Certificate.', '33333333-3333-3333-3333-000000000014'),
                  ('55555555-5555-5555-5555-000000004003', '44444444-4444-4444-4444-000000000004', 'Endorsement from the Office of the Building Official', 'The Office of the Building Official (OBO) gives this for your building.', '33333333-3333-3333-3333-000000000014'),
                  ('55555555-5555-5555-5555-000000004004', '44444444-4444-4444-4444-000000000004', 'Certificate of Completion', 'Shows the building work is finished.', '33333333-3333-3333-3333-000000000014'),
                  ('55555555-5555-5555-5555-000000004005', '44444444-4444-4444-4444-000000000004', 'Certified true copy of your Certificate of Occupancy fee assessment', 'The Office of the Building Official (OBO) gives you this assessment.', '33333333-3333-3333-3333-000000000014'),
                  ('55555555-5555-5555-5555-000000004006', '44444444-4444-4444-4444-000000000004', 'If your business place was built differently from its approved plans: an as-built plan, with your building permit.', NULL, '33333333-3333-3333-3333-000000000014'),
                  ('55555555-5555-5555-5555-000000004007', '44444444-4444-4444-4444-000000000004', 'If your business place must have a wet standpipe, an automatic fire suppression system, or an automatic fire alarm: a Fire Safety Compliance and Commissioning Report (FSCCR) from your contractor.', NULL, '33333333-3333-3333-3333-000000000014');
                """);

            migrationBuilder.Sql("""
                INSERT INTO roadmap_rules (id, category_id, city_id, business_type, step_id, requirement_id, effect, sort_order) VALUES
                  ('66666666-6666-6666-6666-000000000140', NULL, NULL, NULL, '44444444-4444-4444-4444-000000000004', '55555555-5555-5555-5555-000000004002', 'Include', 1),
                  ('66666666-6666-6666-6666-000000000141', NULL, NULL, NULL, '44444444-4444-4444-4444-000000000004', '55555555-5555-5555-5555-000000004003', 'Include', 2),
                  ('66666666-6666-6666-6666-000000000142', NULL, NULL, NULL, '44444444-4444-4444-4444-000000000004', '55555555-5555-5555-5555-000000004004', 'Include', 3),
                  ('66666666-6666-6666-6666-000000000143', NULL, NULL, NULL, '44444444-4444-4444-4444-000000000004', '55555555-5555-5555-5555-000000004005', 'Include', 4),
                  ('66666666-6666-6666-6666-000000000144', NULL, NULL, NULL, '44444444-4444-4444-4444-000000000004', '55555555-5555-5555-5555-000000004006', 'Include', 6),
                  ('66666666-6666-6666-6666-000000000145', NULL, NULL, NULL, '44444444-4444-4444-4444-000000000004', '55555555-5555-5555-5555-000000004007', 'Include', 7);
                UPDATE roadmap_rules SET sort_order = 5 WHERE id = '66666666-6666-6666-6666-000000000050';
                UPDATE requirements SET description = 'The fee is 15% of all fees charged by the city. The lowest fee is ₱500. If the city''s fees are zero, this fee is zero.', source_id = '33333333-3333-3333-3333-000000000014' WHERE id = '55555555-5555-5555-5555-000000004001';
                """);

            migrationBuilder.Sql("""
                UPDATE requirements SET name = 'If your business is in Barangay San Antonio: a barangay clearance for renovation. If you did not renovate, a Certificate of Non-Renovation from the building administrator instead.', description = NULL WHERE id = '55555555-5555-5555-5555-000000002001';
                UPDATE requirements SET name = 'If your business is in Barangay San Antonio: a Comprehensive General Liability (CGL) insurance policy for your business.', description = NULL WHERE id = '55555555-5555-5555-5555-000000002004';
                UPDATE requirements SET name = 'If your business is in Barangay San Antonio: a space use fee of ₱12.10 for every square meter. The lowest fee is ₱121.', description = NULL WHERE id = '55555555-5555-5555-5555-000000002005';
                UPDATE requirements SET name = 'If your business is in Barangay San Antonio: a ₱220 business plate fee.', description = NULL WHERE id = '55555555-5555-5555-5555-000000002006';
                UPDATE registration_steps SET actions = 'Ask your barangay hall for its list of requirements. Barangays can ask for different papers.
                Prepare copies of your DTI or SEC papers and your lease contract or land title.
                Go to your barangay hall and submit them.
                Pay the fees at the cashier.
                Get your barangay business clearance.' WHERE id = '44444444-4444-4444-4444-000000000002';
                UPDATE source_references SET name = 'Example list from Barangay San Antonio, Pasig' WHERE id = '33333333-3333-3333-3333-000000000003';
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                UPDATE requirements SET name = 'Barangay clearance for renovation', description = 'If you did not renovate, bring a Certificate of Non-Renovation from the building administrator instead.' WHERE id = '55555555-5555-5555-5555-000000002001';
                UPDATE requirements SET name = 'Business insurance policy', description = 'A Comprehensive General Liability (CGL) insurance policy for your business.' WHERE id = '55555555-5555-5555-5555-000000002004';
                UPDATE requirements SET name = 'Space use fee', description = '₱12.10 for every square meter. The lowest fee is ₱121. Confirm the exact amount at your barangay hall.' WHERE id = '55555555-5555-5555-5555-000000002005';
                UPDATE requirements SET name = 'Business plate fee', description = '₱220. Confirm the exact amount at your barangay hall.' WHERE id = '55555555-5555-5555-5555-000000002006';
                UPDATE registration_steps SET actions = 'Prepare copies of your DTI or SEC papers, lease contract, and insurance.
                Go to your barangay hall and submit them.
                Pay the fees at the cashier.
                Get your clearance and business plate.' WHERE id = '44444444-4444-4444-4444-000000000002';
                UPDATE source_references SET name = 'Barangay Requirements based on San Antonio, Pasig (confirmed by AsikaGo research, Oct 5, 2026)' WHERE id = '33333333-3333-3333-3333-000000000003';
                UPDATE requirements SET description = '15% of all fees charged by the city. The lowest fee is ₱500. If the city''s fees are zero, this fee is zero. Ask BFP Pasig for the full list of documents.', source_id = '33333333-3333-3333-3333-000000000005' WHERE id = '55555555-5555-5555-5555-000000004001';
                UPDATE roadmap_rules SET sort_order = 1 WHERE id = '66666666-6666-6666-6666-000000000050';
                """);

            // Checkmarks on the new documents go with them. Photos do not: document_photos restricts the delete,
            // so rolling back fails while photos exist instead of leaving files in Storage with no metadata.
            migrationBuilder.Sql("""
                DELETE FROM requirement_progress WHERE requirement_id IN ('55555555-5555-5555-5555-000000004002', '55555555-5555-5555-5555-000000004003', '55555555-5555-5555-5555-000000004004', '55555555-5555-5555-5555-000000004005', '55555555-5555-5555-5555-000000004006', '55555555-5555-5555-5555-000000004007');
                DELETE FROM roadmap_rules WHERE id IN ('66666666-6666-6666-6666-000000000140', '66666666-6666-6666-6666-000000000141', '66666666-6666-6666-6666-000000000142', '66666666-6666-6666-6666-000000000143', '66666666-6666-6666-6666-000000000144', '66666666-6666-6666-6666-000000000145');
                DELETE FROM requirements WHERE id IN ('55555555-5555-5555-5555-000000004002', '55555555-5555-5555-5555-000000004003', '55555555-5555-5555-5555-000000004004', '55555555-5555-5555-5555-000000004005', '55555555-5555-5555-5555-000000004006', '55555555-5555-5555-5555-000000004007');
                DELETE FROM source_references WHERE id = '33333333-3333-3333-3333-000000000014';
                """);
        }
    }
}
