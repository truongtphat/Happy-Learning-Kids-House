using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DreamyLearn.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SeedRewards : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // TODO(review-vi): machine-translated Vietnamese name.
            migrationBuilder.InsertData(
                table: "reward",
                columns: new[] { "id", "slug", "name_json", "image" },
                values: new object[]
                {
                    new Guid("6d1f8a10-0001-4a2b-9c3d-000000000001"),
                    "first-lesson",
                    "{\"en\":\"First lesson\",\"vi\":\"Bài học đầu tiên\"}",
                    "first-lesson.webp",
                });

            // TODO(review-vi): machine-translated Vietnamese name.
            migrationBuilder.InsertData(
                table: "reward",
                columns: new[] { "id", "slug", "name_json", "image" },
                values: new object[]
                {
                    new Guid("6d1f8a10-0002-4a2b-9c3d-000000000002"),
                    "five-lessons",
                    "{\"en\":\"Five lessons\",\"vi\":\"Năm bài học\"}",
                    "five-lessons.webp",
                });

            // TODO(review-vi): machine-translated Vietnamese name.
            migrationBuilder.InsertData(
                table: "reward",
                columns: new[] { "id", "slug", "name_json", "image" },
                values: new object[]
                {
                    new Guid("6d1f8a10-0003-4a2b-9c3d-000000000003"),
                    "ten-lessons",
                    "{\"en\":\"Ten lessons\",\"vi\":\"Mười bài học\"}",
                    "ten-lessons.webp",
                });

            // TODO(review-vi): machine-translated Vietnamese name.
            migrationBuilder.InsertData(
                table: "reward",
                columns: new[] { "id", "slug", "name_json", "image" },
                values: new object[]
                {
                    new Guid("6d1f8a10-0004-4a2b-9c3d-000000000004"),
                    "three-stars",
                    "{\"en\":\"Three stars\",\"vi\":\"Ba ngôi sao\"}",
                    "three-stars.webp",
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "reward",
                keyColumn: "id",
                keyValue: new Guid("6d1f8a10-0001-4a2b-9c3d-000000000001"));

            migrationBuilder.DeleteData(
                table: "reward",
                keyColumn: "id",
                keyValue: new Guid("6d1f8a10-0002-4a2b-9c3d-000000000002"));

            migrationBuilder.DeleteData(
                table: "reward",
                keyColumn: "id",
                keyValue: new Guid("6d1f8a10-0003-4a2b-9c3d-000000000003"));

            migrationBuilder.DeleteData(
                table: "reward",
                keyColumn: "id",
                keyValue: new Guid("6d1f8a10-0004-4a2b-9c3d-000000000004"));
        }
    }
}
