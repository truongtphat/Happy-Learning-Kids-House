namespace DreamyLearn.Api.Features.Proposals;

public static class ProposalErrors
{
    public const string NotFound = "not_found";
    public const string UnknownKind = "unknown_kind";
    public const string InvalidContent = "invalid_content";
    public const string InvalidNote = "invalid_note";
    public const string InvalidStatus = "invalid_status";
    public const string TooManyOpen = "too_many_open_proposals";
    public const string NotOpen = "proposal_not_open";
    public const string NotReady = "proposal_not_ready";
    public const string HashNeeded = "content_hash_needed";
    public const string ChangedSince = "changed_since";
    public const string NewerState = "newer_state";
}
