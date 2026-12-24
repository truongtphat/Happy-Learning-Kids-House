using System.Collections.Concurrent;
using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;

namespace DreamyLearn.Api.Tests.Integration;

public sealed record RecordedQuery(string Text, IReadOnlyList<NpgsqlParameter> Parameters);

// Keeps every statement the API sends, so a test can count them and ask the database how it runs them.
public sealed class QueryRecorder : DbCommandInterceptor
{
    private readonly ConcurrentQueue<RecordedQuery> _queries = new();

    public IReadOnlyList<RecordedQuery> Queries => [.. _queries];

    public void Clear() => _queries.Clear();

    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
        DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
        Record(command);
        return new(result);
    }

    public override ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(
        DbCommand command, CommandEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        Record(command);
        return new(result);
    }

    private void Record(DbCommand command) =>
        _queries.Enqueue(new RecordedQuery(
            command.CommandText,
            [.. command.Parameters.Cast<NpgsqlParameter>().Select(parameter => parameter.Clone())]));
}
