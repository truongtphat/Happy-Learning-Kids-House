using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddAiAccess : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "password_hash",
                table: "staff_user",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "email",
                table: "staff_user",
                type: "character varying(320)",
                maxLength: 320,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(320)",
                oldMaxLength: 320);

            migrationBuilder.AddColumn<string>(
                name: "access_state",
                table: "staff_user",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string[]>(
                name: "areas",
                table: "staff_user",
                type: "text[]",
                nullable: false,
                defaultValue: new string[0]);

            migrationBuilder.AddColumn<int>(
                name: "check_misses",
                table: "staff_user",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "check_word",
                table: "staff_user",
                type: "character varying(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "decided_at",
                table: "staff_user",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "name",
                table: "staff_user",
                type: "character varying(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "note",
                table: "staff_user",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "reason",
                table: "staff_user",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "requested_at",
                table: "staff_user",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "terms_version",
                table: "staff_user",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ai_settings",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    access_on = table.Column<bool>(type: "boolean", nullable: false),
                    requests_on = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_ai_settings", x => x.id);
                    table.CheckConstraint("ck_ai_settings_only_one", "id = 1");
                });

            migrationBuilder.CreateTable(
                name: "guest_key",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: false),
                    hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    expires_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    last_used_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    ended_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guest_key", x => x.id);
                    table.ForeignKey(
                        name: "fk_guest_key_staff_user_staff_id",
                        column: x => x.staff_id,
                        principalTable: "staff_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "password_reset",
                columns: table => new
                {
                    hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: false),
                    expires_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    used_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_password_reset", x => x.hash);
                    table.ForeignKey(
                        name: "fk_password_reset_staff_user_staff_id",
                        column: x => x.staff_id,
                        principalTable: "staff_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "security_event",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    kind = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: true),
                    by_id = table.Column<Guid>(type: "uuid", nullable: true),
                    detail = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_security_event", x => x.id);
                });

            migrationBuilder.AddCheckConstraint(
                name: "ck_staff_user_only_guests_without_sign_in",
                table: "staff_user",
                sql: "(role = 'Guest') = (email IS NULL) AND (role = 'Guest') = (password_hash IS NULL)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_staff_user_outsiders_have_a_state",
                table: "staff_user",
                sql: "role NOT IN ('Contributor', 'Guest') OR access_state IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_guest_key_hash",
                table: "guest_key",
                column: "hash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_guest_key_staff_id",
                table: "guest_key",
                column: "staff_id");

            migrationBuilder.CreateIndex(
                name: "ix_password_reset_staff_id",
                table: "password_reset",
                column: "staff_id");

            migrationBuilder.CreateIndex(
                name: "ix_security_event_at",
                table: "security_event",
                column: "at");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ai_settings");

            migrationBuilder.DropTable(
                name: "guest_key");

            migrationBuilder.DropTable(
                name: "password_reset");

            migrationBuilder.DropTable(
                name: "security_event");

            migrationBuilder.DropCheckConstraint(
                name: "ck_staff_user_only_guests_without_sign_in",
                table: "staff_user");

            migrationBuilder.DropCheckConstraint(
                name: "ck_staff_user_outsiders_have_a_state",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "access_state",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "areas",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "check_misses",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "check_word",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "decided_at",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "name",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "note",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "reason",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "requested_at",
                table: "staff_user");

            migrationBuilder.DropColumn(
                name: "terms_version",
                table: "staff_user");

            migrationBuilder.AlterColumn<string>(
                name: "password_hash",
                table: "staff_user",
                type: "text",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "email",
                table: "staff_user",
                type: "character varying(320)",
                maxLength: 320,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "character varying(320)",
                oldMaxLength: 320,
                oldNullable: true);
        }
    }
}
