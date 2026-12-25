using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Mcp;

/// <summary>What is kept about a call. There is no field for arguments or answers on purpose.</summary>
public sealed record FinishedCall(string Tool, AiCallOutcome Outcome, string? Code, TimeSpan Duration, int RequestBytes, int AnswerBytes, Guid? ItemId);

public sealed partial class CallRecorder(DreamyLearnDbContext db, TimeProvider clock, ILogger<CallRecorder> logger)
{
    // Numbers are nice to have: a failure here never fails the call.
    public async Task RecordAsync(McpCaller caller, FinishedCall call)
    {
        try
        {
            var now = clock.GetUtcNow();
            var milliseconds = (int)call.Duration.TotalMilliseconds;
            await db.Database.ExecuteSqlAsync(
                $"""
                INSERT INTO ai_call (id, at, staff_id, client, tool, outcome, code, duration_ms, request_bytes, answer_bytes, item_id)
                VALUES ({Guid.CreateVersion7(now)}, {now}, {caller.StaffId}, {caller.Client}, {call.Tool}, {call.Outcome.ToString()}, {call.Code},
                        {milliseconds}, {call.RequestBytes}, {call.AnswerBytes}, {call.ItemId});
                INSERT INTO ai_usage_day AS total (day, staff_id, client, tool, calls, problems, refused, failed, total_ms)
                VALUES ({DateOnly.FromDateTime(now.UtcDateTime)}, {caller.StaffId}, {caller.Client}, {call.Tool}, 1,
                        {One(call, AiCallOutcome.Problem)}, {One(call, AiCallOutcome.Refused)}, {One(call, AiCallOutcome.Failed)}, {milliseconds})
                ON CONFLICT (day, staff_id, client, tool) DO UPDATE SET
                    calls = total.calls + 1,
                    problems = total.problems + excluded.problems,
                    refused = total.refused + excluded.refused,
                    failed = total.failed + excluded.failed,
                    total_ms = total.total_ms + excluded.total_ms
                """,
                CancellationToken.None);
        }
        catch (Exception exception)
        {
            // Without the exception's text: it can name what was written.
            LogNotRecorded(exception.GetType().Name);
        }
    }

    private static int One(FinishedCall call, AiCallOutcome outcome) => call.Outcome == outcome ? 1 : 0;

    [LoggerMessage(Level = LogLevel.Error, Message = "A call of an AI tool was not recorded: {Error}")]
    private partial void LogNotRecorded(string error);
}
