using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddMediaName : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "name",
                table: "media_asset",
                type: "character varying(80)",
                maxLength: 80,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "name",
                table: "media_asset");
        }
    }
}
