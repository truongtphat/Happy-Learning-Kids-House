using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Tts;

public sealed record TtsPlanEntry(TtsJob Job, bool Exists);

public sealed record TtsFailure(string Key, string Code);

public sealed record TtsGenerationResult(int Generated, int Skipped, IReadOnlyList<TtsFailure> Failed);

public sealed class TtsTooManyJobsException : InvalidOperationException
{
    public TtsTooManyJobsException()
        : base("Too many speech jobs for one request.")
    {
    }
}

public sealed class TtsGenerator(
    DreamyLearnDbContext db,
    ITextToSpeech speech,
    IAudioEncoder encoder,
    IMediaStorage storage)
{
    public const int MaxJobsPerCall = 50;
    public const string GenerationFailedCode = "generation_failed";

    private const string AudioContentType = "audio/ogg";

    public async Task<IReadOnlyList<TtsPlanEntry>> PlanAsync(LessonVersion version, CancellationToken cancellationToken)
    {
        var voices = await db.Voices.AsNoTracking().ToListAsync(cancellationToken);
        var jobs = TtsPlanner.Plan(version.Id, version.ContentJson, voices);
        var keys = jobs.Select(job => job.Key).ToList();
        var storedKeys = (await db.MediaAssets.AsNoTracking()
            .Where(asset => keys.Contains(asset.R2Key))
            .Select(asset => asset.R2Key)
            .ToListAsync(cancellationToken))
            .ToHashSet();

        return jobs.Select(job => new TtsPlanEntry(job, storedKeys.Contains(job.Key))).ToList();
    }

    public async Task<TtsGenerationResult> GenerateAsync(LessonVersion version, CancellationToken cancellationToken)
    {
        var plan = await PlanAsync(version, cancellationToken);
        var pending = plan.Where(entry => !entry.Exists).Select(entry => entry.Job).ToList();
        if (pending.Count > MaxJobsPerCall)
        {
            throw new TtsTooManyJobsException();
        }

        var voices = (await db.Voices.AsNoTracking().ToListAsync(cancellationToken)).ToDictionary(voice => voice.Id);
        var generated = 0;
        var failed = new List<TtsFailure>();
        foreach (var job in pending)
        {
            try
            {
                await StoreAsync(job, voices[job.VoiceId], cancellationToken);
                generated++;
            }
            catch (Exception exception) when (exception is not (TtsNotConfiguredException or OperationCanceledException))
            {
                failed.Add(new TtsFailure(job.Key, GenerationFailedCode));
            }
        }

        return new TtsGenerationResult(generated, plan.Count - pending.Count, failed);
    }

    private async Task StoreAsync(TtsJob job, Voice voice, CancellationToken cancellationToken)
    {
        var raw = await speech.SynthesizeAsync(job.Text, voice, cancellationToken);
        var encoded = await encoder.ToOpusAsync(raw, cancellationToken);

        using (var content = new MemoryStream(encoded))
        {
            await storage.SaveAsync(job.Key, content, AudioContentType, cancellationToken);
        }

        var asset = new MediaAsset
        {
            Id = Guid.CreateVersion7(),
            R2Key = job.Key,
            Kind = MediaKind.Audio,
            Locale = job.Locale,
            VoiceId = job.VoiceId,
            Bytes = encoded.LongLength,
            DurationMs = null,
        };
        db.MediaAssets.Add(asset);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            db.Entry(asset).State = EntityState.Detached;
            await storage.DeleteAsync(job.Key, cancellationToken);
            throw;
        }
    }
}
