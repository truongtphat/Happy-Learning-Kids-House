namespace DreamyLearn.Api.Data.Entities;

// Anonymous totals only: never add a column that refers to an account, a child or a device.
public sealed class MetricCounter
{
    public required DateOnly Day { get; set; }
    public required string Name { get; set; }
    public required string Bucket { get; set; }
    public required string Device { get; set; }
    public required long Count { get; set; }
}
