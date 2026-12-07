using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AsikaGo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddDocumentPhotos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
                VALUES ('document-photos', 'document-photos', false, 5242880,
                    ARRAY['image/jpeg', 'image/png', 'image/webp'])
                ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 5242880,
                    allowed_mime_types = EXCLUDED.allowed_mime_types;
                """);
            migrationBuilder.CreateTable(
                name: "document_photos",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    roadmap_id = table.Column<Guid>(type: "uuid", nullable: false),
                    requirement_id = table.Column<Guid>(type: "uuid", nullable: false),
                    storage_path = table.Column<string>(type: "text", nullable: false),
                    content_type = table.Column<string>(type: "text", nullable: false),
                    size_bytes = table.Column<long>(type: "bigint", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_document_photos", x => x.id);
                    table.ForeignKey(
                        name: "fk_document_photos_requirements_requirement_id",
                        column: x => x.requirement_id,
                        principalTable: "requirements",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_document_photos_user_roadmaps_roadmap_id",
                        column: x => x.roadmap_id,
                        principalTable: "user_roadmaps",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_document_photos_requirement_id",
                table: "document_photos",
                column: "requirement_id");

            migrationBuilder.CreateIndex(
                name: "ix_document_photos_roadmap_id_requirement_id",
                table: "document_photos",
                columns: new[] { "roadmap_id", "requirement_id" });

            migrationBuilder.CreateIndex(
                name: "ix_document_photos_storage_path",
                table: "document_photos",
                column: "storage_path",
                unique: true);
            // Only the backend database role accesses metadata; no public Data API policies.
            migrationBuilder.Sql("ALTER TABLE document_photos ENABLE ROW LEVEL SECURITY;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "document_photos");
        }
    }
}
