namespace DreamyLearn.Api.Features.Mcp;

/// <summary>The areas a tool belongs to; one of them is enough. Every tool has this or <see cref="ForEveryAreaAttribute"/>, else nobody can call it.</summary>
[AttributeUsage(AttributeTargets.Method)]
public sealed class ForAreaAttribute(params string[] areas) : Attribute
{
    public IReadOnlyList<string> Areas { get; } = areas;
}

[AttributeUsage(AttributeTargets.Method)]
public sealed class ForEveryAreaAttribute : Attribute;
