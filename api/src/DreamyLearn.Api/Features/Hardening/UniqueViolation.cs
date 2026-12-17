using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DreamyLearn.Api.Features.Hardening;

public static class UniqueViolation
{
    private const string UniqueViolationSqlState = "23505";

    public static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: UniqueViolationSqlState };
}
