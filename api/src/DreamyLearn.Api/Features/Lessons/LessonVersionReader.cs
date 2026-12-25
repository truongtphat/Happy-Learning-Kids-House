using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

/// <summary>A version with what a person needs to judge it: who made it, what children have now, and its pictures.</summary>
public sealed class LessonVersionReader(DreamyLearnDbContext db)
{
    private const string PictureField = "image";

    public async Task<LessonVersionResponse> ReadAsync(LessonVersion version, CancellationToken cancellationToken)
    {
        var content = JsonElement.Parse(version.ContentJson);
        var maker = await db.StaffUsers
            .Where(staff => staff.Id == version.AuthorId)
            .Select(staff => staff.Name ?? staff.Email)
            .FirstOrDefaultAsync(cancellationToken);
        var publishedVersion = await db.Lessons
            .Where(lesson => lesson.Id == version.LessonId)
            .Select(lesson => lesson.CurrentPublishedVersion)
            .FirstOrDefaultAsync(cancellationToken);
        return new LessonVersionResponse(
            version.Version,
            LessonVersionStatusNames.ToWireName(version.Status),
            version.AuthorId,
            version.ReviewerId,
            version.ReviewNote,
            version.PublishedAt,
            content,
            LessonJson.Hash(version.ContentJson),
            version.MadeWith,
            version.Status == LessonVersionStatus.InReview ? LessonContentRules.CheckForReview(content).Notes : [],
            maker,
            publishedVersion,
            await FindPicturesAsync(version, content, cancellationToken));
    }

    // Same owners as when publishing: someone else's waiting picture is missing here too.
    private async Task<IReadOnlyList<LessonPicture>> FindPicturesAsync(LessonVersion version, JsonElement content, CancellationToken cancellationToken)
    {
        var keys = ContentPath.ValuesOf(content, PictureField).Distinct().Select(PictureFiles.KeyOf).ToList();
        if (keys.Count == 0)
        {
            return [];
        }

        var makers = await db.LessonVersions
            .Where(other => other.LessonId == version.LessonId && other.Version <= version.Version && other.AuthorId != null)
            .Select(other => other.AuthorId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);
        var pictures = await db.MediaAssets.AsNoTracking()
            .UsableBy(makers)
            .Where(asset => keys.Contains(asset.R2Key))
            .Select(asset => new { asset.R2Key, asset.Id })
            .ToListAsync(cancellationToken);
        return pictures.ConvertAll(asset => new LessonPicture(PictureFiles.NameOf(asset.R2Key), asset.Id));
    }
}
