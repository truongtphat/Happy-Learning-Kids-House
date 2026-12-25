using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddSceneUse : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "scene_id",
                table: "lesson",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "scene_id",
                table: "island",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_lesson_scene_id",
                table: "lesson",
                column: "scene_id");

            migrationBuilder.CreateIndex(
                name: "ix_island_scene_id",
                table: "island",
                column: "scene_id");

            migrationBuilder.AddForeignKey(
                name: "fk_island_scenes_scene_id",
                table: "island",
                column: "scene_id",
                principalTable: "scene",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_lesson_scenes_scene_id",
                table: "lesson",
                column: "scene_id",
                principalTable: "scene",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_island_scenes_scene_id",
                table: "island");

            migrationBuilder.DropForeignKey(
                name: "fk_lesson_scenes_scene_id",
                table: "lesson");

            migrationBuilder.DropIndex(
                name: "ix_lesson_scene_id",
                table: "lesson");

            migrationBuilder.DropIndex(
                name: "ix_island_scene_id",
                table: "island");

            migrationBuilder.DropColumn(
                name: "scene_id",
                table: "lesson");

            migrationBuilder.DropColumn(
                name: "scene_id",
                table: "island");
        }
    }
}
