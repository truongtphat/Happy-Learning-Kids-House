using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddMadeWith : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "made_with",
                table: "lesson_version",
                type: "character varying(60)",
                maxLength: 60,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "made_with",
                table: "lesson_version");
        }
    }
}
