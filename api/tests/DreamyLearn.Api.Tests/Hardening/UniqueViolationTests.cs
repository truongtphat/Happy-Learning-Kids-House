using DreamyLearn.Api.Features.Hardening;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DreamyLearn.Api.Tests.Hardening;

public sealed class UniqueViolationTests
{
    [Fact]
    public void DetectsPostgresUniqueViolation()
    {
        var violation = new DbUpdateException("m", new PostgresException("m", "ERROR", "ERROR", "23505"));
        var plain = new DbUpdateException("m");

        Assert.True(UniqueViolation.IsUniqueViolation(violation));
        Assert.False(UniqueViolation.IsUniqueViolation(plain));
    }
}
