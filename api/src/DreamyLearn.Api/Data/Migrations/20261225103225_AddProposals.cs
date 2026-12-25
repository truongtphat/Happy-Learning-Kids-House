using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddProposals : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "made_with",
                table: "media_asset",
                type: "character varying(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "owner_id",
                table: "media_asset",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "uploaded_at",
                table: "media_asset",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "content_proposal",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    kind = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    title = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    content_json = table.Column<string>(type: "jsonb", nullable: false),
                    based_on = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: false),
                    made_with = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    decided_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    made_id = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_content_proposal", x => x.id);
                    table.CheckConstraint("ck_content_proposal_decided_has_a_time", "status NOT IN ('Accepted', 'Declined') OR decided_at IS NOT NULL");
                    table.ForeignKey(
                        name: "fk_content_proposal_staff_user_staff_id",
                        column: x => x.staff_id,
                        principalTable: "staff_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_media_asset_owner_id",
                table: "media_asset",
                column: "owner_id",
                filter: "owner_id IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_asset_owned_has_a_time",
                table: "media_asset",
                sql: "owner_id IS NULL OR uploaded_at IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_content_proposal_staff_id_id",
                table: "content_proposal",
                columns: new[] { "staff_id", "id" });

            migrationBuilder.CreateIndex(
                name: "ix_content_proposal_status_id",
                table: "content_proposal",
                columns: new[] { "status", "id" });

            migrationBuilder.AddForeignKey(
                name: "fk_media_asset_staff_user_owner_id",
                table: "media_asset",
                column: "owner_id",
                principalTable: "staff_user",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_media_asset_staff_user_owner_id",
                table: "media_asset");

            migrationBuilder.DropTable(
                name: "content_proposal");

            migrationBuilder.DropIndex(
                name: "ix_media_asset_owner_id",
                table: "media_asset");

            migrationBuilder.DropCheckConstraint(
                name: "ck_media_asset_owned_has_a_time",
                table: "media_asset");

            migrationBuilder.DropColumn(
                name: "made_with",
                table: "media_asset");

            migrationBuilder.DropColumn(
                name: "owner_id",
                table: "media_asset");

            migrationBuilder.DropColumn(
                name: "uploaded_at",
                table: "media_asset");
        }
    }
}
