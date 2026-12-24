using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddLearningRecord : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "art_seconds",
                table: "child_play_day",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "drawings",
                table: "child_play_day",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "lesson_practice",
                columns: table => new
                {
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    visits = table.Column<int>(type: "integer", nullable: false),
                    seconds = table.Column<int>(type: "integer", nullable: true),
                    questions = table.Column<int>(type: "integer", nullable: false),
                    first_try_correct = table.Column<int>(type: "integer", nullable: false),
                    last_played_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lesson_practice", x => new { x.child_id, x.lesson_id });
                    table.ForeignKey(
                        name: "fk_lesson_practice_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_lesson_practice_lesson_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "lesson",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_lesson_practice_lesson_id",
                table: "lesson_practice",
                column: "lesson_id");

            // Lessons already played keep their numbers. Their time was never sent, so it stays unknown.
            migrationBuilder.Sql(
                """
                INSERT INTO lesson_practice (child_id, lesson_id, visits, seconds, questions, first_try_correct, last_played_at)
                SELECT child_id,
                       lesson_id,
                       count(*) FILTER (WHERE type = 'Started'),
                       NULL,
                       count(*) FILTER (WHERE type = 'Answered' AND payload_json ->> 'attempt' = '1'),
                       count(*) FILTER (WHERE type = 'Answered' AND payload_json ->> 'attempt' = '1' AND payload_json ->> 'correct' = 'true'),
                       max(occurred_at)
                FROM progress_event
                GROUP BY child_id, lesson_id;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "lesson_practice");

            migrationBuilder.DropColumn(
                name: "art_seconds",
                table: "child_play_day");

            migrationBuilder.DropColumn(
                name: "drawings",
                table: "child_play_day");
        }
    }
}
