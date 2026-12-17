using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "curriculum_tag",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    framework = table.Column<string>(type: "text", nullable: false),
                    subject = table.Column<string>(type: "text", nullable: false),
                    grade_or_level = table.Column<string>(type: "text", nullable: false),
                    code = table.Column<string>(type: "text", nullable: false),
                    description_json = table.Column<string>(type: "jsonb", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_curriculum_tag", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "island",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    sort = table.Column<int>(type: "integer", nullable: false),
                    color = table.Column<string>(type: "text", nullable: false),
                    name_json = table.Column<string>(type: "jsonb", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_island", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "parent_account",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    email = table.Column<string>(type: "character varying(320)", maxLength: 320, nullable: false),
                    password_hash = table.Column<string>(type: "text", nullable: false),
                    ui_locale = table.Column<string>(type: "text", nullable: false),
                    consent_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_parent_account", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "reward",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    name_json = table.Column<string>(type: "jsonb", nullable: false),
                    image = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_reward", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "staff_user",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    email = table.Column<string>(type: "character varying(320)", maxLength: 320, nullable: false),
                    password_hash = table.Column<string>(type: "text", nullable: false),
                    role = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_staff_user", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "voice",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    locale = table.Column<string>(type: "text", nullable: false),
                    accent = table.Column<string>(type: "text", nullable: true),
                    kind = table.Column<string>(type: "text", nullable: false),
                    tts_provider_voice = table.Column<string>(type: "text", nullable: true),
                    sample_url = table.Column<string>(type: "text", nullable: true),
                    active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_voice", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "level",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    island_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sort = table.Column<int>(type: "integer", nullable: false),
                    title_json = table.Column<string>(type: "jsonb", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_level", x => x.id);
                    table.ForeignKey(
                        name: "fk_level_island_island_id",
                        column: x => x.island_id,
                        principalTable: "island",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "child_profile",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    parent_id = table.Column<Guid>(type: "uuid", nullable: false),
                    nickname = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    avatar_id = table.Column<string>(type: "text", nullable: false),
                    birth_year = table.Column<int>(type: "integer", nullable: false),
                    ui_locale = table.Column<string>(type: "text", nullable: false),
                    voice_en_id = table.Column<Guid>(type: "uuid", nullable: true),
                    voice_vi_id = table.Column<Guid>(type: "uuid", nullable: true),
                    auto_voice = table.Column<bool>(type: "boolean", nullable: false),
                    picture_pin_hash = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_child_profile", x => x.id);
                    table.ForeignKey(
                        name: "fk_child_profile_parent_account_parent_id",
                        column: x => x.parent_id,
                        principalTable: "parent_account",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_child_profile_voices_voice_en_id",
                        column: x => x.voice_en_id,
                        principalTable: "voice",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_child_profile_voices_voice_vi_id",
                        column: x => x.voice_vi_id,
                        principalTable: "voice",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "media_asset",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    r2key = table.Column<string>(type: "text", nullable: false),
                    kind = table.Column<string>(type: "text", nullable: false),
                    locale = table.Column<string>(type: "text", nullable: true),
                    voice_id = table.Column<Guid>(type: "uuid", nullable: true),
                    bytes = table.Column<long>(type: "bigint", nullable: false),
                    duration_ms = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_media_asset", x => x.id);
                    table.ForeignKey(
                        name: "fk_media_asset_voices_voice_id",
                        column: x => x.voice_id,
                        principalTable: "voice",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lesson",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    level_id = table.Column<Guid>(type: "uuid", nullable: false),
                    slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    sort = table.Column<int>(type: "integer", nullable: false),
                    title_json = table.Column<string>(type: "jsonb", nullable: false),
                    current_published_version = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lesson", x => x.id);
                    table.ForeignKey(
                        name: "fk_lesson_level_level_id",
                        column: x => x.level_id,
                        principalTable: "level",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "child_reward",
                columns: table => new
                {
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    reward_id = table.Column<Guid>(type: "uuid", nullable: false),
                    earned_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_child_reward", x => new { x.child_id, x.reward_id });
                    table.ForeignKey(
                        name: "fk_child_reward_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_child_reward_reward_reward_id",
                        column: x => x.reward_id,
                        principalTable: "reward",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lesson_curriculum",
                columns: table => new
                {
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    curriculum_tag_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lesson_curriculum", x => new { x.lesson_id, x.curriculum_tag_id });
                    table.ForeignKey(
                        name: "fk_lesson_curriculum_curriculum_tag_curriculum_tag_id",
                        column: x => x.curriculum_tag_id,
                        principalTable: "curriculum_tag",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_lesson_curriculum_lesson_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "lesson",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lesson_progress",
                columns: table => new
                {
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    best_stars = table.Column<int>(type: "integer", nullable: false),
                    completed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    attempts = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lesson_progress", x => new { x.child_id, x.lesson_id });
                    table.ForeignKey(
                        name: "fk_lesson_progress_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_lesson_progress_lesson_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "lesson",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lesson_version",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false),
                    content_json = table.Column<string>(type: "jsonb", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    author_id = table.Column<Guid>(type: "uuid", nullable: true),
                    reviewer_id = table.Column<Guid>(type: "uuid", nullable: true),
                    review_note = table.Column<string>(type: "text", nullable: true),
                    pack_url = table.Column<string>(type: "text", nullable: true),
                    pack_hash = table.Column<string>(type: "text", nullable: true),
                    published_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lesson_version", x => x.id);
                    table.ForeignKey(
                        name: "fk_lesson_version_lesson_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "lesson",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_lesson_version_staff_user_author_id",
                        column: x => x.author_id,
                        principalTable: "staff_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_lesson_version_staff_user_reviewer_id",
                        column: x => x.reviewer_id,
                        principalTable: "staff_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "progress_event",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_version = table.Column<int>(type: "integer", nullable: false),
                    activity_id = table.Column<string>(type: "text", nullable: true),
                    type = table.Column<string>(type: "text", nullable: false),
                    payload_json = table.Column<string>(type: "jsonb", nullable: false),
                    occurred_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    received_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_progress_event", x => x.id);
                    table.ForeignKey(
                        name: "fk_progress_event_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_progress_event_lesson_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "lesson",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_child_profile_parent_id",
                table: "child_profile",
                column: "parent_id");

            migrationBuilder.CreateIndex(
                name: "ix_child_profile_voice_en_id",
                table: "child_profile",
                column: "voice_en_id");

            migrationBuilder.CreateIndex(
                name: "ix_child_profile_voice_vi_id",
                table: "child_profile",
                column: "voice_vi_id");

            migrationBuilder.CreateIndex(
                name: "ix_child_reward_reward_id",
                table: "child_reward",
                column: "reward_id");

            migrationBuilder.CreateIndex(
                name: "ix_island_slug",
                table: "island",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_lesson_level_id_slug",
                table: "lesson",
                columns: new[] { "level_id", "slug" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_lesson_curriculum_curriculum_tag_id",
                table: "lesson_curriculum",
                column: "curriculum_tag_id");

            migrationBuilder.CreateIndex(
                name: "ix_lesson_progress_lesson_id",
                table: "lesson_progress",
                column: "lesson_id");

            migrationBuilder.CreateIndex(
                name: "ix_lesson_version_author_id",
                table: "lesson_version",
                column: "author_id");

            migrationBuilder.CreateIndex(
                name: "ix_lesson_version_lesson_id_version",
                table: "lesson_version",
                columns: new[] { "lesson_id", "version" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_lesson_version_reviewer_id",
                table: "lesson_version",
                column: "reviewer_id");

            migrationBuilder.CreateIndex(
                name: "ix_level_island_id",
                table: "level",
                column: "island_id");

            migrationBuilder.CreateIndex(
                name: "ix_media_asset_voice_id",
                table: "media_asset",
                column: "voice_id");

            migrationBuilder.CreateIndex(
                name: "ix_parent_account_email",
                table: "parent_account",
                column: "email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_progress_event_child_id_received_at",
                table: "progress_event",
                columns: new[] { "child_id", "received_at" });

            migrationBuilder.CreateIndex(
                name: "ix_progress_event_lesson_id",
                table: "progress_event",
                column: "lesson_id");

            migrationBuilder.CreateIndex(
                name: "ix_reward_slug",
                table: "reward",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_staff_user_email",
                table: "staff_user",
                column: "email",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "child_reward");

            migrationBuilder.DropTable(
                name: "lesson_curriculum");

            migrationBuilder.DropTable(
                name: "lesson_progress");

            migrationBuilder.DropTable(
                name: "lesson_version");

            migrationBuilder.DropTable(
                name: "media_asset");

            migrationBuilder.DropTable(
                name: "progress_event");

            migrationBuilder.DropTable(
                name: "reward");

            migrationBuilder.DropTable(
                name: "curriculum_tag");

            migrationBuilder.DropTable(
                name: "staff_user");

            migrationBuilder.DropTable(
                name: "child_profile");

            migrationBuilder.DropTable(
                name: "lesson");

            migrationBuilder.DropTable(
                name: "parent_account");

            migrationBuilder.DropTable(
                name: "voice");

            migrationBuilder.DropTable(
                name: "level");

            migrationBuilder.DropTable(
                name: "island");
        }
    }
}
