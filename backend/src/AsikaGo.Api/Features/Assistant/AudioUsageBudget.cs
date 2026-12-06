namespace AsikaGo.Api.Features.Assistant;

// shortcut: in-memory limits reset on restart, use a shared store before running multiple API instances.
public sealed class AudioUsageBudget(TimeProvider clock)
{
    private readonly Dictionary<Guid, double> _secondsByUser = [];
    private DateOnly _day;

    public bool TryReserve(Guid userId, double seconds)
    {
        lock (_secondsByUser)
        {
            var today = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
            if (today != _day)
            {
                _secondsByUser.Clear();
                _day = today;
            }

            var used = _secondsByUser.GetValueOrDefault(userId);
            if (used + seconds > 600)
                return false;
            // Reserve before OpenAI: parallel requests and failed calls cannot bypass the spend cap.
            _secondsByUser[userId] = used + seconds;
            return true;
        }
    }
}
