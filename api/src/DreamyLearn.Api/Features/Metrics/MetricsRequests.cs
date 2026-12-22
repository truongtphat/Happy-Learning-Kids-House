namespace DreamyLearn.Api.Features.Metrics;

public sealed record MetricsRequest(IReadOnlyList<MetricCount>? Counters);

public sealed record MetricCount(string Name, string? Bucket, string Device, string Day, int Count);
