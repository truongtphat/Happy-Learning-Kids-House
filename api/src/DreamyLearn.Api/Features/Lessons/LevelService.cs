using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace DreamyLearn.Api.Features.Lessons;

public enum LevelProblem
{
    IslandNotFound,
    TooManyLevels,
    OrderMismatch,
    LevelHasLessons,
}

public static class LevelProblemCodes
{
    public static string Of(LevelProblem problem) => problem switch
    {
        LevelProblem.IslandNotFound => "not_found",
        LevelProblem.TooManyLevels => "too_many_levels",
        LevelProblem.OrderMismatch => "level_order_mismatch",
        LevelProblem.LevelHasLessons => "level_has_lessons",
        _ => throw new ArgumentOutOfRangeException(nameof(problem), problem, null),
    };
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
        await using var transaction = await BeginAsync(cancellationToken);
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
        await CommitAsync(transaction, cancellationToken);
        return (created, null);
    }

    /// <summary>
    /// Changes the order of an island's levels. Published lessons carry the number of their level, and children's progress
    /// refers to those lessons, so a level with lessons keeps its place.
    /// </summary>
    public async Task<LevelProblem?> ReorderAsync(Guid islandId, IReadOnlyList<Guid> levelIds, CancellationToken cancellationToken)
    {
        await using var transaction = await BeginAsync(cancellationToken);
        if (!await LockIslandAsync(islandId, cancellationToken))
        {
            return LevelProblem.IslandNotFound;
        }

        var (moves, problem) = await PlanOrderAsync(islandId, levelIds, cancellationToken);
        if (problem is not null)
        {
            return problem;
        }

        foreach (var (level, place) in moves)
        {
            level.Sort = place;
        }

        await db.SaveChangesAsync(cancellationToken);
        await CommitAsync(transaction, cancellationToken);
        return null;
    }

    /// <summary>Why this order is not possible now, or null.</summary>
    public async Task<LevelProblem?> FindOrderProblemAsync(Guid islandId, IReadOnlyList<Guid> levelIds, CancellationToken cancellationToken) =>
        (await PlanOrderAsync(islandId, levelIds, cancellationToken)).Problem;

    private async Task<(IReadOnlyList<(Level Level, int Place)> Moves, LevelProblem? Problem)> PlanOrderAsync(
        Guid islandId,
        IReadOnlyList<Guid> levelIds,
        CancellationToken cancellationToken)
    {
        var levels = await db.Levels.Where(level => level.IslandId == islandId).OrderBy(level => level.Sort).ToListAsync(cancellationToken);
        if (levelIds.Count != levels.Count || !levelIds.ToHashSet().SetEquals(levels.Select(level => level.Id)))
        {
            return ([], LevelProblem.OrderMismatch);
        }

        var places = levels.ConvertAll(level => level.Sort);
        var moves = levels
            .Select(level => (Level: level, Place: places[IndexOf(levelIds, level.Id)]))
            .Where(move => move.Place != move.Level.Sort)
            .ToList();
        var movedIds = moves.ConvertAll(move => move.Level.Id);
        return await db.Lessons.AnyAsync(lesson => movedIds.Contains(lesson.LevelId), cancellationToken)
            ? ([], LevelProblem.LevelHasLessons)
            : (moves, null);
    }

    // Null inside the transaction of a caller, who then commits.
    private async Task<IDbContextTransaction?> BeginAsync(CancellationToken cancellationToken) =>
        db.Database.CurrentTransaction is null ? await db.Database.BeginTransactionAsync(cancellationToken) : null;

    private static Task CommitAsync(IDbContextTransaction? transaction, CancellationToken cancellationToken) =>
        transaction?.CommitAsync(cancellationToken) ?? Task.CompletedTask;

    // Two changes at once: the second waits, so two levels never get the same place.
    private async Task<bool> LockIslandAsync(Guid islandId, CancellationToken cancellationToken) =>
        await db.Database.SqlQuery<Guid>($"SELECT id AS \"Value\" FROM island WHERE id = {islandId} FOR UPDATE").ToListAsync(cancellationToken) is { Count: 1 };

    private static int IndexOf(IReadOnlyList<Guid> ids, Guid id) => ids.TakeWhile(candidate => candidate != id).Count();
}
