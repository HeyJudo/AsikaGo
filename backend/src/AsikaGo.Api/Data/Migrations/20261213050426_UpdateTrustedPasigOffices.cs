using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AsikaGo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class UpdateTrustedPasigOffices : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Step 2: remove Barangay San Antonio's single-barangay hours from the generic card and link the official Pasig directory.
            migrationBuilder.Sql("""
                UPDATE offices
                SET name = 'Barangay hall (where your business is located)',
                    address = 'Your local barangay hall in Pasig City (exact address, phone, and hours vary by barangay)',
                    website = 'https://pasigcity.gov.ph/about-pasig-city/directory',
                    hours = NULL,
                    source = 'Pasig City Government Directory (https://pasigcity.gov.ph/about-pasig-city/directory); individual barangay hall addresses and hours vary by barangay',
                    checked_on = '2026-12-13',
                    is_verified = false
                WHERE id = '77777777-7777-7777-7777-000000000003';
                """);

            // Step 2: add verified Pasig City fallback contacts (CRIO — Barangay Affairs and Liga ng mga Barangay) so users and Ask have a real way to confirm their hall.
            migrationBuilder.Sql("""
                INSERT INTO offices (id, step_id, city_id, sort_order, name, access, address, website, hours, phone, email, maps_url, source, checked_on, is_verified) VALUES
                  ('77777777-7777-7777-7777-000000000030', '44444444-4444-4444-4444-000000000002', '11111111-1111-1111-1111-111111111103', 2, 'Pasig City Barangay Affairs (CRIO) — to confirm your barangay hall', 'InPerson', '3/F, Temporary Pasig City Hall, Eulogio Amang Rodriguez Ave., Bridgetowne, Rosario, Pasig City', 'https://pasigcity.gov.ph/about-pasig-city/directory', 'Mon-Thu, 7:00 AM-6:00 PM', '(02) 8643-1111 local 1851', 'crio-bao@pasigcity.gov.ph', 'https://maps.app.goo.gl/QbDeGZrUv2jTp7859', 'Pasig City Government Directory (https://pasigcity.gov.ph/about-pasig-city/directory); Pasig City EO PCG-03 s. 2025; EO PCG-22 s. 2026', '2026-12-13', true),
                  ('77777777-7777-7777-7777-000000000031', '44444444-4444-4444-4444-000000000002', '11111111-1111-1111-1111-111111111103', 3, 'Liga ng mga Barangay (LNB) Pasig — to confirm your barangay hall', 'InPerson', '2/F, Temporary Pasig City Hall, Eulogio Amang Rodriguez Ave., Bridgetowne, Rosario, Pasig City', 'https://pasigcity.gov.ph/about-pasig-city/directory', 'Mon-Thu, 7:00 AM-6:00 PM', '(02) 8643-1111 local 1762', NULL, 'https://maps.app.goo.gl/QbDeGZrUv2jTp7859', 'Pasig City Government Directory (https://pasigcity.gov.ph/about-pasig-city/directory); EO PCG-22 s. 2026', '2026-12-13', true);
                """);

            // Steps 10A & 10B: reconcile BIR RDO 43 card with primary bir.gov.ph RMCs (10-2025 & 46-2025) and linked Google Maps pin (Estancia East Wing Building, Units 504 & 506, 5th Floor).
            migrationBuilder.Sql("""
                UPDATE offices
                SET address = 'Unit 504 & 506, 5th Floor, Estancia East Wing Building, Capitol Commons, Meralco Ave., Pasig City',
                    hours = 'Mon-Fri, 8:00 AM-5:00 PM',
                    phone = '(02) 8898-4500',
                    email = 'rdo_43css@bir.gov.ph',
                    maps_url = 'https://maps.app.goo.gl/sqahQ4Q2tV55AtsY9',
                    source = 'BIR RMC No. 10-2025 Annex 2 (https://bir-cdn.bir.gov.ph/BIR/pdf/Annex%202%20(RMC%20No.%2010-2025).pdf); BIR RMC No. 46-2025 Annex 2; BIR RR 7B CY 2026 Security Annex B; BIR RDO 043 - Pasig City (https://www.facebook.com/birgovph.rdo043)',
                    checked_on = '2026-12-13',
                    is_verified = true
                WHERE id IN ('77777777-7777-7777-7777-000000000027', '77777777-7777-7777-7777-000000000029');
                """);

            // Steps 10A & 10B (Online): update verification date and primary BIR RMC source for phone.
            migrationBuilder.Sql("""
                UPDATE offices
                SET source = 'BIR ORUS (https://orus.bir.gov.ph/); BIR RMC No. 10-2025 Annex 2 (https://bir-cdn.bir.gov.ph/BIR/pdf/Annex%202%20(RMC%20No.%2010-2025).pdf); BIR RDO 043 - Pasig City (https://www.facebook.com/birgovph.rdo043)',
                    checked_on = '2026-12-13'
                WHERE id IN ('77777777-7777-7777-7777-000000000026', '77777777-7777-7777-7777-000000000028');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM offices
                WHERE id IN ('77777777-7777-7777-7777-000000000030', '77777777-7777-7777-7777-000000000031');
                """);

            migrationBuilder.Sql("""
                UPDATE offices
                SET name = 'Barangay hall',
                    address = 'The barangay where the business is located',
                    website = NULL,
                    hours = 'Monday to Thursday, 7:00 AM to 6:00 PM (closed Fridays, weekends, and holidays)',
                    source = 'https://www.facebook.com/bsapasig/posts/heads-up-all-businesses-in-barangay-san-antonio-pasig-city-please-be-guided-acco/1387559936737967/',
                    checked_on = '2026-10-21',
                    is_verified = false
                WHERE id = '77777777-7777-7777-7777-000000000003';
                """);

            migrationBuilder.Sql("""
                UPDATE offices
                SET address = 'BIR RDO 043 Pasig City, 5/F Estancia West Wing Offices, Capitol Commons, Pasig',
                    hours = 'Mon-Fri, 8:00 AM-5:00 PM',
                    phone = '(02) 8898-4500',
                    email = 'rdo_43css@bir.gov.ph',
                    maps_url = 'https://maps.app.goo.gl/sqahQ4Q2tV55AtsY9',
                    source = 'BIR RDO 043 - Pasig City; https://www.facebook.com/birgovph.rdo043',
                    checked_on = '2026-10-21',
                    is_verified = true
                WHERE id IN ('77777777-7777-7777-7777-000000000027', '77777777-7777-7777-7777-000000000029');
                """);

            migrationBuilder.Sql("""
                UPDATE offices
                SET source = 'BIR RDO 043 - Pasig City; https://www.facebook.com/birgovph.rdo043',
                    checked_on = '2026-10-21'
                WHERE id IN ('77777777-7777-7777-7777-000000000026', '77777777-7777-7777-7777-000000000028');
                """);
        }
    }
}
