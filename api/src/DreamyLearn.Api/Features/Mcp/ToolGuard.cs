using System.Diagnostics;
using System.Text;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using ModelContextProtocol;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp;

/// <summary>Stands around every tool: counts, checks the rights, runs it, hides our mistakes, records.</summary>
public static partial class ToolGuard
{
    private const string UnknownToolName = "unknown";

    public static McpRequestHandler<ListToolsRequestParams, ListToolsResult> ShowOnlyOwn(McpRequestHandler<ListToolsRequestParams, ListToolsResult> next) =>
        async (request, cancellationToken) =>
        {
            var caller = await FindCallerAsync(request, cancellationToken);
            var answer = await next(request, cancellationToken);
            answer.Tools = answer.Tools.Where(tool => FindTool(request.Server, tool.Name) is { } known && caller.MayUse(known)).ToList();
            // The list depends on the person.
            answer.CacheScope = CacheScope.Private;
            return answer;
        };

    public static McpRequestHandler<CallToolRequestParams, CallToolResult> Guard(McpRequestHandler<CallToolRequestParams, CallToolResult> next) =>
        async (request, cancellationToken) =>
        {
            var started = Stopwatch.GetTimestamp();
            var services = request.Services!;
            var caller = await FindCallerAsync(request, cancellationToken);
            request.Items[typeof(McpCaller).Name] = caller;
            var tool = FindTool(request.Server, request.Params?.Name);

            var refusal = await FindRefusalAsync(services, caller, tool, cancellationToken);
            var (answer, outcome) = refusal is null
                ? await RunAsync(next, request, tool!, cancellationToken)
                : (ToolAnswer.Problem(refusal), AiCallOutcome.Refused);
            if (refusal is not null and not McpErrors.CannotCount)
            {
                await NoteRefusedAsync(services, caller);
            }

            await services.GetRequiredService<CallRecorder>().RecordAsync(caller, new FinishedCall(
                tool?.Name ?? UnknownToolName,
                outcome,
                ToolAnswer.CodeOf(answer),
                Stopwatch.GetElapsedTime(started),
                request.Params?.Arguments?.Values.Sum(argument => Encoding.UTF8.GetByteCount(argument.GetRawText())) ?? 0,
                answer.Content.OfType<TextContentBlock>().Sum(block => Encoding.UTF8.GetByteCount(block.Text)),
                ToolAnswer.ItemOf(answer)));
            return answer;
        };

    /// <summary>Guides and prompts hold nothing secret, but reading them counts too. They are not in the usage numbers.</summary>
    public static McpRequestHandler<TRequest, TResult> GuardReading<TRequest, TResult>(McpRequestHandler<TRequest, TResult> next)
        where TRequest : RequestParams =>
        async (request, cancellationToken) =>
        {
            var services = request.Services!;
            var caller = await FindCallerAsync(request, cancellationToken);
            var refusal = await FindLimitAsync(services, caller, cancellationToken) ?? (caller.Areas.Count > 0 ? null : McpErrors.AreaMissing);
            if (refusal is null)
            {
                try
                {
                    return await next(request, cancellationToken);
                }
                catch (Exception exception) when (exception is not (McpException or OperationCanceledException))
                {
                    LogFailed(LoggerOf(services), "reading", exception.GetType().Name);
                    throw;
                }
            }

            if (refusal != McpErrors.CannotCount)
            {
                await NoteRefusedAsync(services, caller);
            }

            throw new McpProtocolException(McpErrors.HintFor(refusal), McpErrorCode.InvalidRequest);
        };

    private static async Task<string?> FindRefusalAsync(IServiceProvider services, McpCaller caller, McpTool? tool, CancellationToken cancellationToken) =>
        await FindLimitAsync(services, caller, cancellationToken)
        ?? (tool is null ? McpErrors.UnknownTool : caller.MayUse(tool) ? null : McpErrors.AreaMissing);

    private static async Task<string?> FindLimitAsync(IServiceProvider services, McpCaller caller, CancellationToken cancellationToken)
    {
        try
        {
            return await services.GetRequiredService<CallLimits>().CountAsync(caller, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // Without a count there is no limit, so nothing runs.
            LogFailed(LoggerOf(services), "count", exception.GetType().Name);
            return McpErrors.CannotCount;
        }
    }

    private static async Task<(CallToolResult Answer, AiCallOutcome Outcome)> RunAsync(
        McpRequestHandler<CallToolRequestParams, CallToolResult> next,
        RequestContext<CallToolRequestParams> request,
        McpTool tool,
        CancellationToken cancellationToken)
    {
        if (!tool.Accepts(request.Params?.Arguments))
        {
            return (ToolAnswer.Problem(McpErrors.InvalidArguments), AiCallOutcome.Problem);
        }

        try
        {
            await using var saving = tool.OnlyReads
                ? null
                : await AiAccessLock.HoldToSaveAsync(request.Services!.GetRequiredService<DreamyLearnDbContext>(), cancellationToken);
            if (saving is not null && !await MayStillUseAsync(request, tool, cancellationToken))
            {
                return (ToolAnswer.Problem(McpErrors.AreaMissing), AiCallOutcome.Refused);
            }

            var answer = await next(request, cancellationToken);
            // Every answer of ours has structured content; without it the package reports a failure.
            return answer.StructuredContent is null
                ? (ToolAnswer.Problem(McpErrors.InternalError), AiCallOutcome.Failed)
                : (answer, answer.IsError == true ? AiCallOutcome.Problem : AiCallOutcome.Done);
        }
        catch (Exception exception) when (exception is JsonException or ArgumentException or FormatException)
        {
            return (ToolAnswer.Problem(McpErrors.InvalidArguments), AiCallOutcome.Problem);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // Only the kind of mistake: its text can hold what the person wrote.
            LogFailed(LoggerOf(request.Services!), tool.Name, exception.GetType().Name);
            return (ToolAnswer.Problem(McpErrors.InternalError), AiCallOutcome.Failed);
        }
    }

    // The rights may have been taken away since the call began.
    private static async Task<bool> MayStillUseAsync(MessageContext request, McpTool tool, CancellationToken cancellationToken) =>
        (await FindCallerAsync(request, cancellationToken)).MayUse(tool)
        && await request.Services!.GetRequiredService<AiAccessCheck>().IsStillOpenAsync(request.User!, cancellationToken);

    private static async Task NoteRefusedAsync(IServiceProvider services, McpCaller caller)
    {
        try
        {
            await services.GetRequiredService<CallLimits>().NoteRefusedAsync(caller, CancellationToken.None);
        }
        catch (Exception exception)
        {
            LogFailed(LoggerOf(services), "count refused", exception.GetType().Name);
        }
    }

    private static Task<McpCaller> FindCallerAsync(MessageContext request, CancellationToken cancellationToken) => McpCaller.FindAsync(
        request.User,
        request.JsonRpcMessage.Context?.ClientInfo?.Name,
        request.Services!.GetRequiredService<AiAccessCheck>(),
        cancellationToken);

    private static McpTool? FindTool(McpServer server, string? name) =>
        name is not null && server.ServerOptions.ToolCollection is { } tools && tools.TryGetPrimitive(name, out var tool) ? McpTool.Of(tool) : null;

    private static ILogger LoggerOf(IServiceProvider services) =>
        services.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(ToolGuard).FullName!);

    [LoggerMessage(Level = LogLevel.Error, Message = "The AI tool call {Tool} failed: {Error}")]
    private static partial void LogFailed(ILogger logger, string tool, string error);
}
