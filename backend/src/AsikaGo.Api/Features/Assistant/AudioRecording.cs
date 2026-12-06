using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;

namespace AsikaGo.Api.Features.Assistant;

internal static class AudioRecording
{
    public static async Task<double> DurationAsync(Stream audio, string contentType, CancellationToken ct)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(5));
        using var probe = new Process
        {
            StartInfo = new ProcessStartInfo("ffprobe")
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardInput = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
            },
        };
        // Only stdin is readable; embedded file paths or network URLs cannot be opened.
        foreach (var argument in new[] { "-v", "quiet", "-protocol_whitelist", "pipe", "-f",
            contentType == "audio/webm" ? "matroska,webm" : "mov", "-i", "pipe:0",
            "-show_entries", "packet=pts_time,duration_time:stream=codec_type,duration:format=duration",
            "-of", "json" })
            probe.StartInfo.ArgumentList.Add(argument);

        var started = false;
        try
        {
            probe.Start();
            started = true;
            var output = ReadOutputAsync();
            await Task.WhenAll(WriteAudioAsync(), output, probe.WaitForExitAsync(timeout.Token));
            if (probe.ExitCode != 0)
                throw new InvalidDataException("Invalid audio recording.");

            using var json = JsonDocument.Parse(output.Result);
            var streams = json.RootElement.GetProperty("streams");
            if (streams.GetArrayLength() != 1 || streams[0].GetProperty("codec_type").GetString() != "audio")
                throw new InvalidDataException("Send one audio track without video.");
            var end = 0d;
            var beginning = 0d;
            var packetSeconds = 0d;
            var packets = json.RootElement.GetProperty("packets");
            foreach (var packet in packets.EnumerateArray())
            {
                if (!packet.TryGetProperty("pts_time", out var pts)
                    || !packet.TryGetProperty("duration_time", out var duration)
                    || !double.TryParse(pts.GetString(), CultureInfo.InvariantCulture, out var start)
                    || !double.TryParse(duration.GetString(), CultureInfo.InvariantCulture, out var seconds)
                    || !double.IsFinite(start) || !double.IsFinite(seconds) || seconds <= 0)
                    throw new InvalidDataException("Cannot measure audio duration.");
                end = Math.Max(end, start + seconds);
                beginning = Math.Min(beginning, start);
                packetSeconds += seconds;
            }

            end = Math.Max(end - beginning, packetSeconds);
            if (contentType == "audio/mp4" && packets.GetArrayLength() == 0)
            {
                // Header duration comes from the client file, so a crafted MP4 can under-report; the 2 MB upload cap bounds the cost.
                end = Math.Max(
                    HeaderDuration(streams[0]),
                    json.RootElement.TryGetProperty("format", out var format) && format.ValueKind == JsonValueKind.Object
                        ? HeaderDuration(format)
                        : 0);
            }

            // MediaRecorder encoders can pad the final audio packet by a few milliseconds.
            if (end <= 0 || end > 60.1)
                throw new InvalidDataException("Recording must be at most 60 seconds.");
            return Math.Min(end, 60);
        }
        catch (Exception e) when (e is Win32Exception || e is OperationCanceledException && !ct.IsCancellationRequested)
        {
            throw new OpenAIException("Audio validation is unavailable.", e);
        }
        catch (Exception e) when (e is JsonException or KeyNotFoundException or IOException)
        {
            throw new InvalidDataException("Invalid audio recording.", e);
        }
        finally
        {
            if (started && !probe.HasExited)
                probe.Kill(entireProcessTree: true);
            audio.Position = 0;
        }

        async Task WriteAudioAsync()
        {
            await audio.CopyToAsync(probe.StandardInput.BaseStream, timeout.Token);
            probe.StandardInput.Close();
        }

        async Task<ReadOnlyMemory<byte>> ReadOutputAsync()
        {
            var bytes = new byte[1024 * 1024 + 1];
            var count = await probe.StandardOutput.BaseStream.ReadAtLeastAsync(bytes, bytes.Length, false, timeout.Token);
            if (count == bytes.Length)
                throw new InvalidDataException("Too many audio packets.");
            return bytes.AsMemory(0, count);
        }

        static double HeaderDuration(JsonElement element) =>
            element.TryGetProperty("duration", out var duration)
            && duration.ValueKind == JsonValueKind.String
            && double.TryParse(duration.GetString(), CultureInfo.InvariantCulture, out var seconds)
            && double.IsFinite(seconds) && seconds > 0
                ? seconds
                : 0;
    }
}
