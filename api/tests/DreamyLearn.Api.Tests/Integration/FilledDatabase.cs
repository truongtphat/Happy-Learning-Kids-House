using DreamyLearn.Api.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[CollectionDefinition("filled database")]
public sealed class FilledDatabaseGroup : ICollectionFixture<FilledDatabase>;

// Its own database with enough rows that PostgreSQL uses an index wherever one fits.
public sealed class FilledDatabase : IAsyncLifetime
{
    private const string Fill = """
        SET session_replication_role = replica;

        INSERT INTO lesson (id, level_id, slug, sort, title_json, current_published_version)
        SELECT gen_random_uuid(), (SELECT id FROM level LIMIT 1), 'filled-' || n, n, '{"en":"Filled","vi":"Filled"}', 1
        FROM generate_series(1, 5000) AS n;

        INSERT INTO parent_account (id, consent_at, consent_version, created_at, email, password_hash, ui_locale)
        SELECT gen_random_uuid(), now(), '1', now(), 'filled-' || n || '@example.com', 'none', 'en'
        FROM generate_series(1, 5000) AS n;

        INSERT INTO child_profile (id, auto_voice, avatar_id, birth_year, created_at, nickname, parent_id, ui_locale)
        SELECT gen_random_uuid(), false, 'fox', 2019, now(), 'Filled', id, 'en' FROM parent_account;

        INSERT INTO refresh_token (id, account_kind, created_at, expires_at, family_id, parent_id, token_hash)
        SELECT gen_random_uuid(), 'Parent', now(), now() + interval '30 days', gen_random_uuid(), parent.id, gen_random_uuid()::text
        FROM parent_account AS parent, generate_series(1, 20);

        INSERT INTO progress_event (id, child_id, lesson_id, lesson_version, occurred_at, payload_json, received_at, type)
        SELECT gen_random_uuid(), child.id, (SELECT id FROM lesson WHERE slug = 'filled-1'), 1, now(), '{}', now(), 'Started'
        FROM child_profile AS child, generate_series(1, 20);

        INSERT INTO lesson_progress (child_id, lesson_id, attempts, best_stars, updated_at)
        SELECT child.id, lesson.id, 1, 1, now()
        FROM child_profile AS child, (SELECT id FROM lesson LIMIT 20) AS lesson;

        INSERT INTO lesson_practice (child_id, lesson_id, visits, questions, first_try_correct, last_played_at)
        SELECT child_id, lesson_id, 1, 1, 1, now() FROM lesson_progress;

        RESET session_replication_role;
        ANALYZE;
        """;

    // Many tests run at the same time; filling may take longer than one request may.
    private static readonly TimeSpan _fillTimeout = TimeSpan.FromMinutes(3);

    public PostgresApiFactory Factory { get; } = new();

    public QueryRecorder Recorder { get; } = new();

    public WebApplicationFactory<Program> App { get; private set; } = null!;

    public async ValueTask InitializeAsync()
    {
        await Factory.InitializeAsync();
        App = Factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.ConfigureDbContext<DreamyLearnDbContext>(options => options.AddInterceptors(Recorder))));
        await ApiTestClient.QueryDatabaseAsync(App, db =>
        {
            db.Database.SetCommandTimeout(_fillTimeout);
            return db.Database.ExecuteSqlRawAsync(EscapeBraces(Fill));
        });
    }

    public async ValueTask DisposeAsync()
    {
        await App.DisposeAsync();
        await Factory.DisposeAsync();
    }

    private static string EscapeBraces(string sql) =>
        sql.Replace("{", "{{", StringComparison.Ordinal).Replace("}", "}}", StringComparison.Ordinal);
}
