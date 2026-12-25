using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DreamyLearn.Api.Features.Mcp;

/// <summary>Creates the login for AI tools and sets its rights. Run it after every migration; a new table has no rights until it is named here.</summary>
public static class McpLoginCommand
{
    public const string Name = "prepare-mcp-login";

    // Everything that is not here is closed: parents, children, progress, passes, devices, paths, sessions and passwords.
    private const string Rights = """
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {0};
        GRANT USAGE ON SCHEMA public TO {0};

        GRANT SELECT ON island, level, lesson, lesson_version, lesson_curriculum, curriculum_tag, media_asset, voice,
            scene, scene_version, coloring_page, art_kit, content_proposal TO {0};
        GRANT INSERT ON lesson, lesson_version, media_asset, content_proposal TO {0};
        GRANT SELECT, INSERT, UPDATE (used_at) ON picture_upload TO {0};
        GRANT UPDATE (content_json, status, author_id, review_note, reviewer_id, made_with, sent_at) ON lesson_version TO {0};
        GRANT UPDATE (title, content_json, based_on, status, made_with, updated_at) ON content_proposal TO {0};

        GRANT SELECT (id, role, name, areas, access_state, session_round) ON staff_user TO {0};
        GRANT SELECT ON ai_settings, ai_tool, ai_connection, ai_token, ai_scope, guest_key TO {0};
        GRANT UPDATE (last_used_at) ON guest_key TO {0};

        GRANT INSERT ON ai_call, security_event TO {0};
        GRANT SELECT, INSERT, UPDATE ON ai_usage_day, ai_call_count TO {0};
        """;

    private const string LoginSettings = "LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS";

    public static async Task<int> RunAsync(IServiceProvider services)
    {
        var logins = services.GetRequiredService<DatabaseLogins>();
        if (NameOf(logins.Mcp) is not { Length: > 0 } name || name == NameOf(logins.Main))
        {
            await Console.Error.WriteLineAsync($"ConnectionStrings:{DatabaseLogins.McpName} must have its own user name.");
            return 1;
        }

        using var scope = services.CreateScope();
        await PrepareAsync(scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>(), logins.Mcp, CancellationToken.None);
        Console.WriteLine($"Prepared the login {name}");
        return 0;
    }

    public static async Task PrepareAsync(DreamyLearnDbContext db, string mcpConnectionString, CancellationToken cancellationToken)
    {
        var login = new NpgsqlConnectionStringBuilder(mcpConnectionString);
        await using var connection = new NpgsqlConnection(db.Database.GetConnectionString());
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);

        var exists = await ReadAsync("SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = $1)::text", login.Username);
        var role = await ReadAsync("SELECT quote_ident($1)", login.Username);
        var password = await ReadAsync("SELECT quote_literal($1)", login.Password);
        await RunSqlAsync($"{(exists == "true" ? "ALTER" : "CREATE")} ROLE {role} {LoginSettings} PASSWORD {password}");
        // A statement that takes longer is a mistake or an attack.
        await RunSqlAsync($"ALTER ROLE {role} SET statement_timeout = '10s'");
        await RunSqlAsync(Rights.Replace("{0}", role, StringComparison.Ordinal));
        await transaction.CommitAsync(cancellationToken);

        async Task<string> ReadAsync(string sql, string? value)
        {
            await using var command = new NpgsqlCommand(sql, connection, transaction);
            command.Parameters.Add(new NpgsqlParameter { Value = value ?? string.Empty });
            return (string)(await command.ExecuteScalarAsync(cancellationToken))!;
        }

        // Names and passwords cannot be parameters here; PostgreSQL itself has quoted them above.
        async Task RunSqlAsync(string sql)
        {
#pragma warning disable CA2100
            await using var command = new NpgsqlCommand(sql, connection, transaction);
#pragma warning restore CA2100
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
    }

    private static string? NameOf(string connectionString) => new NpgsqlConnectionStringBuilder(connectionString).Username;
}
