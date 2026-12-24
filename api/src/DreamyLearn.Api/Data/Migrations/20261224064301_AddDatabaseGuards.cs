using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddDatabaseGuards : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Children's progress belongs to a lesson, so lessons with the same name are never merged automatically.
            migrationBuilder.Sql(
                """
                DO $$
                DECLARE names text;
                BEGIN
                    SELECT string_agg(slug, ', ' ORDER BY slug) INTO names
                    FROM (SELECT slug FROM lesson GROUP BY slug HAVING count(*) > 1) AS double;
                    IF names IS NOT NULL THEN
                        RAISE EXCEPTION 'These lesson names exist more than once: %. Rename or remove the extra lessons, then migrate again.', names;
                    END IF;
                END $$;
                """);

            // The same learning goal stored twice: every lesson moves to the one that stays.
            migrationBuilder.Sql(
                """
                CREATE TEMPORARY TABLE goal_merge ON COMMIT DROP AS
                SELECT id AS old_id, first_value(id) OVER (PARTITION BY framework, code ORDER BY id) AS kept_id
                FROM curriculum_tag;

                INSERT INTO lesson_curriculum (lesson_id, curriculum_tag_id)
                SELECT link.lesson_id, merge.kept_id
                FROM lesson_curriculum AS link
                JOIN goal_merge AS merge ON merge.old_id = link.curriculum_tag_id
                WHERE merge.old_id <> merge.kept_id
                ON CONFLICT DO NOTHING;

                DELETE FROM lesson_curriculum
                WHERE curriculum_tag_id IN (SELECT old_id FROM goal_merge WHERE old_id <> kept_id);

                DELETE FROM curriculum_tag
                WHERE id IN (SELECT old_id FROM goal_merge WHERE old_id <> kept_id);
                """);

            migrationBuilder.DropIndex(
                name: "ix_lesson_level_id_slug",
                table: "lesson");

            migrationBuilder.CreateIndex(
                name: "ix_refresh_token_family_id",
                table: "refresh_token",
                column: "family_id");

            migrationBuilder.CreateIndex(
                name: "ix_refresh_token_parent_id",
                table: "refresh_token",
                column: "parent_id");

            migrationBuilder.CreateIndex(
                name: "ix_lesson_level_id",
                table: "lesson",
                column: "level_id");

            migrationBuilder.CreateIndex(
                name: "ix_lesson_slug",
                table: "lesson",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_curriculum_tag_framework_code",
                table: "curriculum_tag",
                columns: new[] { "framework", "code" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_refresh_token_family_id",
                table: "refresh_token");

            migrationBuilder.DropIndex(
                name: "ix_refresh_token_parent_id",
                table: "refresh_token");

            migrationBuilder.DropIndex(
                name: "ix_lesson_level_id",
                table: "lesson");

            migrationBuilder.DropIndex(
                name: "ix_lesson_slug",
                table: "lesson");

            migrationBuilder.DropIndex(
                name: "ix_curriculum_tag_framework_code",
                table: "curriculum_tag");

            migrationBuilder.CreateIndex(
                name: "ix_lesson_level_id_slug",
                table: "lesson",
                columns: new[] { "level_id", "slug" },
                unique: true);
        }
    }
}
