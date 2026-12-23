using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddPlayDaySource : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "pk_child_play_day",
                table: "child_play_day");

            migrationBuilder.AddColumn<Guid>(
                name: "source_id",
                table: "child_play_day",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddPrimaryKey(
                name: "pk_child_play_day",
                table: "child_play_day",
                columns: new[] { "child_id", "day", "source_id" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "pk_child_play_day",
                table: "child_play_day");

            migrationBuilder.DropColumn(
                name: "source_id",
                table: "child_play_day");

            migrationBuilder.AddPrimaryKey(
                name: "pk_child_play_day",
                table: "child_play_day",
                columns: new[] { "child_id", "day" });
        }
    }
}
