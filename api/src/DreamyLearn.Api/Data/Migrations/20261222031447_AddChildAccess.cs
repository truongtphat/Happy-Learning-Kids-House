using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddChildAccess : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "grown_up_pin_hash",
                table: "parent_account",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "access_pass",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ends_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ended_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    renewed_on_device = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_access_pass", x => x.id);
                    table.ForeignKey(
                        name: "fk_access_pass_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "device_link",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    token_hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    device_kind = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    linked_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    last_seen_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_device_link", x => x.id);
                    table.ForeignKey(
                        name: "fk_device_link_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "device_link_code",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code_hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    expires_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_device_link_code", x => x.id);
                    table.ForeignKey(
                        name: "fk_device_link_code_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_access_pass_child_id",
                table: "access_pass",
                column: "child_id");

            migrationBuilder.CreateIndex(
                name: "ix_device_link_child_id",
                table: "device_link",
                column: "child_id");

            migrationBuilder.CreateIndex(
                name: "ix_device_link_token_hash",
                table: "device_link",
                column: "token_hash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_device_link_code_child_id",
                table: "device_link_code",
                column: "child_id");

            migrationBuilder.CreateIndex(
                name: "ix_device_link_code_code_hash",
                table: "device_link_code",
                column: "code_hash",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "access_pass");

            migrationBuilder.DropTable(
                name: "device_link");

            migrationBuilder.DropTable(
                name: "device_link_code");

            migrationBuilder.DropColumn(
                name: "grown_up_pin_hash",
                table: "parent_account");
        }
    }
}
