using Microsoft.AspNetCore.Http.Features;

namespace AsikaGo.Api.Features.Assistant;

public sealed record TranscribeResponse(string Text);

public static partial class AssistantEndpoints
{
    private const int MaxAudioBytes = 2 * 1024 * 1024;
    private const int MaxAudioRequestBytes = MaxAudioBytes + 64 * 1024;

    private static async Task<IResult> Transcribe(
        HttpRequest request, OpenAIClient openAI, AudioUsageBudget budget, CancellationToken ct)
    {
        if (!Guid.TryParse(request.HttpContext.User.FindFirst("sub")?.Value, out var userId))
            return TypedResults.Unauthorized();
        if (!request.HasFormContentType)
            return AudioInvalid("Send one WebM or MP4 recording as multipart/form-data.");
        if (request.ContentLength > MaxAudioRequestBytes)
            return AudioInvalid("Please keep the recording to 2 MB or less.");

        // Bound the entire upload before form parsing, and keep it below the disk-buffer threshold.
        var buffer = new byte[MaxAudioRequestBytes + 1];
        var length = await request.Body.ReadAtLeastAsync(buffer, buffer.Length, throwOnEndOfStream: false, ct);
        if (length > MaxAudioRequestBytes)
            return AudioInvalid("Please keep the recording to 2 MB or less.");

        using var body = new MemoryStream(buffer, 0, length);
        request.Body = body;
        IFormCollection form;
        try
        {
            form = await request.ReadFormAsync(new FormOptions
            {
                MemoryBufferThreshold = MaxAudioRequestBytes,
                MultipartBodyLengthLimit = MaxAudioRequestBytes,
            }, ct);
        }
        catch (InvalidDataException)
        {
            return AudioInvalid("Send one WebM or MP4 recording as multipart/form-data.");
        }

        if (form.Files.Count != 1 || form.Files[0].Name != "file")
            return AudioInvalid("Send one recording in the file field.");

        var file = form.Files[0];
        if (file.Length == 0 || file.Length > MaxAudioBytes)
            return AudioInvalid("Please send a recording of 2 MB or less.");
        var contentType = file.ContentType.Split(';')[0].Trim().ToLowerInvariant();
        if (contentType is not ("audio/webm" or "audio/mp4"))
            return AudioInvalid("Please use a WebM or MP4 recording.");

        try
        {
            await using var audio = file.OpenReadStream();
            var seconds = await AudioRecording.DurationAsync(audio, contentType, ct);
            if (!budget.TryReserve(userId, seconds))
                return TypedResults.Problem("You've used today's 10 minutes of audio. Please try again tomorrow.",
                    statusCode: StatusCodes.Status429TooManyRequests, title: "Daily audio limit reached");
            var text = await openAI.TranscribeAsync(audio, contentType, ct);
            if (text.Length > 1000)
                text = text[..(char.IsHighSurrogate(text[999]) ? 999 : 1000)];
            return TypedResults.Ok(new TranscribeResponse(text));
        }
        catch (OpenAIException)
        {
            return AssistantUnavailable();
        }
        catch (InvalidDataException)
        {
            return AudioInvalid("Please send a valid WebM or MP4 recording of 60 seconds or less.");
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            return Results.Empty;
        }
    }

    private static IResult AudioInvalid(string message) => TypedResults.ValidationProblem(
        new Dictionary<string, string[]> { ["file"] = [message] });
}
