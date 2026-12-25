namespace DreamyLearn.Api.Features.Media.Pictures;

/// <summary>
/// Makes the white around a figure see-through. It starts at the four edges and follows only connected points,
/// so white inside the figure (eyes, belly) stays. The same rule as remove-white.ts in the Studio.
/// </summary>
public static class WhiteAround
{
    // Every one of red, green and blue above this counts as paper.
    private const byte White = 238;
    private const byte Clear = 10;
    private const byte EdgeOpacity = 128;

    /// <param name="pixels">Red, green, blue and opacity of each point.</param>
    /// <param name="width">Points in a row.</param>
    public static void Remove(Span<byte> pixels, int width)
    {
        var count = pixels.Length / 4;
        var isOutside = new bool[count];
        var waiting = new Stack<int>();
        Span<int> around = stackalloc int[4];

        for (var x = 0; x < width; x++)
        {
            Visit(pixels, x);
            Visit(pixels, count - width + x);
        }

        for (var start = 0; start < count; start += width)
        {
            Visit(pixels, start);
            Visit(pixels, start + width - 1);
        }

        while (waiting.TryPop(out var point))
        {
            foreach (var neighbour in around[..Neighbours(point, width, count, around)])
            {
                Visit(pixels, neighbour);
            }
        }

        for (var point = 0; point < count; point++)
        {
            if (!isOutside[point])
            {
                continue;
            }

            pixels[(point * 4) + 3] = 0;
            // One softer point, or the figure would look cut out with scissors.
            foreach (var neighbour in around[..Neighbours(point, width, count, around)])
            {
                if (!isOutside[neighbour])
                {
                    ref var opacity = ref pixels[(neighbour * 4) + 3];
                    opacity = Math.Min(opacity, EdgeOpacity);
                }
            }
        }

        void Visit(ReadOnlySpan<byte> points, int point)
        {
            var at = points.Slice(point * 4, 4);
            var isPaper = at[0] > White && at[1] > White && at[2] > White;
            if (isOutside[point] || (!isPaper && at[3] > Clear))
            {
                return;
            }

            isOutside[point] = true;
            waiting.Push(point);
        }
    }

    private static int Neighbours(int point, int width, int count, Span<int> found)
    {
        var length = 0;
        var x = point % width;
        if (x > 0)
        {
            found[length++] = point - 1;
        }

        if (x < width - 1)
        {
            found[length++] = point + 1;
        }

        if (point >= width)
        {
            found[length++] = point - width;
        }

        if (point < count - width)
        {
            found[length++] = point + width;
        }

        return length;
    }
}
