using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class GeneraliseRefreshToken : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_refresh_token_parent_account_parent_id",
                table: "refresh_token");

            migrationBuilder.DropIndex(
                name: "ix_refresh_token_parent_id",
                table: "refresh_token");

            migrationBuilder.AddColumn<string>(
                name: "account_kind",
                table: "refresh_token",
                type: "text",
                nullable: false,
                defaultValue: "Parent");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "account_kind",
                table: "refresh_token");

            migrationBuilder.CreateIndex(
                name: "ix_refresh_token_parent_id",
                table: "refresh_token",
                column: "parent_id");

            migrationBuilder.AddForeignKey(
                name: "fk_refresh_token_parent_account_parent_id",
                table: "refresh_token",
                column: "parent_id",
                principalTable: "parent_account",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
