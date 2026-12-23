using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddLearningPaths : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "learning_path",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    parent_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_learning_path", x => x.id);
                    table.ForeignKey(
                        name: "fk_learning_path_parent_account_parent_id",
                        column: x => x.parent_id,
                        principalTable: "parent_account",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "learning_path_child",
                columns: table => new
                {
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    path_id = table.Column<Guid>(type: "uuid", nullable: false),
                    given_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_learning_path_child", x => x.child_id);
                    table.ForeignKey(
                        name: "fk_learning_path_child_child_profile_child_id",
                        column: x => x.child_id,
                        principalTable: "child_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_learning_path_child_learning_path_path_id",
                        column: x => x.path_id,
                        principalTable: "learning_path",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "learning_path_item",
                columns: table => new
                {
                    path_id = table.Column<Guid>(type: "uuid", nullable: false),
                    position = table.Column<int>(type: "integer", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_learning_path_item", x => new { x.path_id, x.position });
                    table.ForeignKey(
                        name: "fk_learning_path_item_learning_path_path_id",
                        column: x => x.path_id,
                        principalTable: "learning_path",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_learning_path_item_lesson_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "lesson",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_learning_path_parent_id",
                table: "learning_path",
                column: "parent_id");

            migrationBuilder.CreateIndex(
                name: "ix_learning_path_child_path_id",
                table: "learning_path_child",
                column: "path_id");

            migrationBuilder.CreateIndex(
                name: "ix_learning_path_item_lesson_id",
                table: "learning_path_item",
                column: "lesson_id");

            migrationBuilder.CreateIndex(
                name: "ix_learning_path_item_path_id_lesson_id",
                table: "learning_path_item",
                columns: new[] { "path_id", "lesson_id" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "learning_path_child");

            migrationBuilder.DropTable(
                name: "learning_path_item");

            migrationBuilder.DropTable(
                name: "learning_path");
        }
    }
}
