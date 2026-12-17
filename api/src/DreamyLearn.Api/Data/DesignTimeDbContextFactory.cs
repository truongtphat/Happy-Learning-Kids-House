using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace DreamyLearn.Api.Data;

// Used only by `dotnet ef` to build the model. It never opens a connection.
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<DreamyLearnDbContext>
{
    public DreamyLearnDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<DreamyLearnDbContext>()
            .UseNpgsql("Host=localhost;Database=dreamylearn")
            .UseSnakeCaseNamingConvention()
            .Options;

        return new DreamyLearnDbContext(options);
    }
}
