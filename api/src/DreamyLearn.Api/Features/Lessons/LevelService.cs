using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

public enum LevelProblem
{
    IslandNotFound,
    TooManyLevels,
    OrderMismatch,
    LevelHasLessons,
}

public sealed class LevelService(DreamyLearnDbContext db)
{
    public const int MaxLevels = 99;

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    /// <summary>Adds a level at the end of its island: the importer knows levels by their position.</summary>
    public async Task<(Level? Level, LevelProblem? Problem)> CreateAsync(
        Guid islandId,
        LocalizedTextResponse title,
        string? contentLanguage,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await LockIslandAsync(islandId, cancellationToken))
        {
            return (null, LevelProblem.IslandNotFound);
        }

        var lastSort = await db.Levels.Where(level => level.IslandId == islandId).MaxAsync(level => (int?)level.Sort, cancellationToken) ?? -1;
        if (lastSort + 1 >= MaxLevels)
        {
            return (null, LevelProblem.TooManyLevels);
        }

        var created = new Level
        {
            Id = Guid.NewGuid(),
            IslandId = islandId,
            Sort = lastSort + 1,
            TitleJson = JsonSerializer.Serialize(title, _jsonOptions),
            ContentLanguage = contentLanguage,
        };
        db.Levels.Add(created);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return (created, null);
    }

    /// <summary>
    /// Changes the order of an island's levels. Published lessons carry the number of their level, and children's progress
    /// refers to those lessons, so a level with lessons keeps its place.
    /// </summary>
    public async Task<LevelProblem?> ReorderAsync(Guid islandId, IReadOnlyList<Guid> levelIds, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await LockIslandAsync(islandId, cancellationToken))
        {
            return LevelProblem.IslandNotFound;
        }

        var levels = await db.Levels.Where(level => level.IslandId == islandId).OrderBy(level => level.Sort).ToListAsync(cancellationToken);
        if (levelIds.Count != levels.Count || !levelIds.ToHashSet().SetEquals(levels.Select(level => level.Id)))
        {
            return LevelProblem.OrderMismatch;
        }

        var places = levels.ConvertAll(level => level.Sort);
        var moved = levels.Where(level => places[IndexOf(levelIds, level.Id)] != level.Sort).ToList();
        var movedIds = moved.ConvertAll(level => level.Id);
        if (await db.Lessons.AnyAsync(lesson => movedIds.Contains(lesson.LevelId), cancellationToken))
        {
            return LevelProblem.LevelHasLessons;
        }

        foreach (var level in moved)
        {
            level.Sort = places[IndexOf(levelIds, level.Id)];
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return null;
    }

    // Two changes at once: the second waits, so two levels never get the same place.
    private async Task<bool> LockIslandAsync(Guid islandId, CancellationToken cancellationToken) =>
        await db.Database.SqlQuery<Guid>($"SELECT id AS \"Value\" FROM island WHERE id = {islandId} FOR UPDATE").ToListAsync(cancellationToken) is { Count: 1 };

    private static int IndexOf(IReadOnlyList<Guid> ids, Guid id) => ids.TakeWhile(candidate => candidate != id).Count();
}
