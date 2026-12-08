using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Windows.Media.Control;
using Windows.Storage.Streams;
using Windows.UI.Notifications;
using Windows.UI.Notifications.Management;

namespace NotchBarHelper;

/// <summary>
/// Native Windows WinRT + Win32 bridge streaming real toast notifications,
/// System Media Transport Controls (SMTC), fullscreen window checks, and Ctrl+V paste
/// as newline-delimited JSON (NDJSON) over stdout/stdin to Electron.
/// </summary>
internal static class Program
{
    private static readonly object StdoutLock = new();
    private static readonly HashSet<uint> SeenNotificationIds = new();
    private static UserNotificationListener? _notifListener;
    private static GlobalSystemMediaTransportControlsSessionManager? _mediaManager;
    private static string _lastMediaSignature = "";
    private static bool _lastFullscreenState = false;

    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [DllImport("user32.dll")]
    private static extern int GetSystemMetrics(int nIndex);

    [DllImport("user32.dll")]
    private static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    private const int SM_CXSCREEN = 0;
    private const int SM_CYSCREEN = 1;
    private const byte VK_CONTROL = 0x11;
    private const byte VK_V = 0x56;
    private const uint KEYEVENTF_KEYUP = 0x0002;

    [StructLayout(LayoutKind.Sequential)]
    private struct RECT
    {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    public static async Task<int> Main()
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8;
        using var cts = new CancellationTokenSource();

        Console.CancelKeyPress += (_, e) =>
        {
            e.Cancel = true;
            cts.Cancel();
        };

        await InitializeNotificationsAsync();
        await InitializeMediaAsync();

        _ = Task.Run(() => ReadStdinLoopAsync(cts.Token), cts.Token);
        _ = Task.Run(() => PollLoopAsync(cts.Token), cts.Token);

        try
        {
            await Task.Delay(Timeout.Infinite, cts.Token);
        }
        catch (TaskCanceledException)
        {
            // Normal exit
        }

        return 0;
    }

    private static void Emit(object payload)
    {
        string json = JsonSerializer.Serialize(payload);
        lock (StdoutLock)
        {
            Console.WriteLine(json);
            Console.Out.Flush();
        }
    }

    private static async Task InitializeNotificationsAsync()
    {
        try
        {
            _notifListener = UserNotificationListener.Current;
            var status = await _notifListener.RequestAccessAsync();
            Emit(new
            {
                type = "notificationStatus",
                status = status.ToString(),
                allowed = status == UserNotificationListenerAccessStatus.Allowed
            });

            if (status == UserNotificationListenerAccessStatus.Allowed)
            {
                await ScanNotificationsAsync(initialSeed: true);
            }
        }
        catch (Exception ex)
        {
            Emit(new
            {
                type = "notificationStatus",
                status = "Unavailable",
                allowed = false,
                error = ex.Message
            });
        }
    }

    private static async Task ScanNotificationsAsync(bool initialSeed)
    {
        if (_notifListener == null) return;
        try
        {
            var access = _notifListener.GetAccessStatus();
            if (access != UserNotificationListenerAccessStatus.Allowed) return;

            IReadOnlyList<UserNotification> list =
                await _notifListener.GetNotificationsAsync(NotificationKinds.Toast);

            var currentIds = new HashSet<uint>();
            foreach (var notif in list)
            {
                currentIds.Add(notif.Id);
                if (SeenNotificationIds.Contains(notif.Id)) continue;
                SeenNotificationIds.Add(notif.Id);

                if (initialSeed) continue;

                string appName = "Windows";
                try
                {
                    appName = notif.AppInfo?.DisplayInfo?.DisplayName ?? "Windows";
                }
                catch
                {
                    // Ignore missing AppInfo on some Win32 notifications
                }

                string title = "";
                string body = "";
                try
                {
                    var binding = notif.Notification.Visual.GetBinding(KnownNotificationBindings.ToastGeneric);
                    if (binding != null)
                    {
                        var texts = binding.GetTextElements().ToList();
                        if (texts.Count > 0) title = texts[0].Text ?? "";
                        if (texts.Count > 1)
                        {
                            body = string.Join(" · ", texts.Skip(1).Select(t => t.Text).Where(s => !string.IsNullOrWhiteSpace(s)));
                        }
                    }
                }
                catch
                {
                    // Ignore malformed toast payload
                }

                Emit(new
                {
                    type = "notification",
                    id = notif.Id,
                    appName,
                    title = string.IsNullOrWhiteSpace(title) ? appName : title,
                    body,
                    timestamp = notif.CreationTime.ToUnixTimeMilliseconds()
                });
            }

            SeenNotificationIds.RemoveWhere(id => !currentIds.Contains(id));
        }
        catch (Exception ex)
        {
            Emit(new { type = "error", source = "notifications", message = ex.Message });
        }
    }

    private static async Task InitializeMediaAsync()
    {
        try
        {
            _mediaManager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
            await EmitCurrentMediaAsync();
        }
        catch (Exception ex)
        {
            Emit(new { type = "error", source = "media", message = ex.Message });
        }
    }

    private static async Task EmitCurrentMediaAsync()
    {
        if (_mediaManager == null) return;
        try
        {
            var session = _mediaManager.GetCurrentSession();
            if (session == null)
            {
                if (_lastMediaSignature != "NONE")
                {
                    _lastMediaSignature = "NONE";
                    Emit(new
                    {
                        type = "media",
                        hasMedia = false,
                        title = "",
                        artist = "",
                        album = "",
                        isPlaying = false,
                        appId = "",
                        thumbnailBase64 = ""
                    });
                }
                return;
            }

            var props = await session.TryGetMediaPropertiesAsync();
            var playback = session.GetPlaybackInfo();
            bool isPlaying = playback.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
            string title = props?.Title ?? "";
            string artist = props?.Artist ?? "";
            string album = props?.AlbumTitle ?? "";
            string appId = session.SourceAppUserModelId ?? "";

            string signature = $"{title}|{artist}|{album}|{isPlaying}|{appId}";
            if (signature == _lastMediaSignature) return;
            _lastMediaSignature = signature;

            string thumbBase64 = "";
            if (props?.Thumbnail != null)
            {
                try
                {
                    using IRandomAccessStreamWithContentType stream = await props.Thumbnail.OpenReadAsync();
                    using var netStream = stream.AsStreamForRead();
                    using var ms = new MemoryStream();
                    await netStream.CopyToAsync(ms);
                    string mime = string.IsNullOrWhiteSpace(stream.ContentType) ? "image/png" : stream.ContentType;
                    thumbBase64 = $"data:{mime};base64,{Convert.ToBase64String(ms.ToArray())}";
                }
                catch
                {
                    thumbBase64 = "";
                }
            }

            Emit(new
            {
                type = "media",
                hasMedia = !string.IsNullOrWhiteSpace(title),
                title,
                artist,
                album,
                isPlaying,
                appId,
                thumbnailBase64 = thumbBase64
            });
        }
        catch
        {
            // Transient SMTC session switches can throw COMException; ignore cleanly
        }
    }

    private static void CheckFullscreen()
    {
        try
        {
            IntPtr hwnd = GetForegroundWindow();
            if (hwnd == IntPtr.Zero) return;
            if (!GetWindowRect(hwnd, out RECT rect)) return;

            int screenW = GetSystemMetrics(SM_CXSCREEN);
            int screenH = GetSystemMetrics(SM_CYSCREEN);
            int winW = rect.Right - rect.Left;
            int winH = rect.Bottom - rect.Top;

            bool isFull = winW >= screenW && winH >= screenH && rect.Left <= 0 && rect.Top <= 0;
            if (isFull != _lastFullscreenState)
            {
                _lastFullscreenState = isFull;
                Emit(new { type = "fullscreen", active = isFull });
            }
        }
        catch
        {
            // Ignore
        }
    }

    private static async Task PollLoopAsync(CancellationToken token)
    {
        int tick = 0;
        while (!token.IsCancellationRequested)
        {
            await ScanNotificationsAsync(initialSeed: false);
            await EmitCurrentMediaAsync();
            if (tick % 2 == 0) CheckFullscreen();
            tick += 1;
            try
            {
                await Task.Delay(750, token);
            }
            catch (TaskCanceledException)
            {
                break;
            }
        }
    }

    private static async Task ReadStdinLoopAsync(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            string? line = await Console.In.ReadLineAsync(token);
            if (line == null) break;
            if (string.IsNullOrWhiteSpace(line)) continue;

            try
            {
                using JsonDocument doc = JsonDocument.Parse(line);
                string action = doc.RootElement.TryGetProperty("action", out var actEl)
                    ? actEl.GetString() ?? ""
                    : "";

                if (action == "playPause" && _mediaManager != null)
                {
                    var session = _mediaManager.GetCurrentSession();
                    if (session != null) await session.TryTogglePlayPauseAsync();
                    await EmitCurrentMediaAsync();
                }
                else if (action == "next" && _mediaManager != null)
                {
                    var session = _mediaManager.GetCurrentSession();
                    if (session != null) await session.TrySkipNextAsync();
                    await EmitCurrentMediaAsync();
                }
                else if (action == "previous" && _mediaManager != null)
                {
                    var session = _mediaManager.GetCurrentSession();
                    if (session != null) await session.TrySkipPreviousAsync();
                    await EmitCurrentMediaAsync();
                }
                else if (action == "dismissNotification" && _notifListener != null)
                {
                    if (doc.RootElement.TryGetProperty("id", out var idEl) && idEl.TryGetUInt32(out uint id))
                    {
                        _notifListener.RemoveNotification(id);
                    }
                }
                else if (action == "requestAccess" && _notifListener != null)
                {
                    var status = await _notifListener.RequestAccessAsync();
                    Emit(new
                    {
                        type = "notificationStatus",
                        status = status.ToString(),
                        allowed = status == UserNotificationListenerAccessStatus.Allowed
                    });
                }
                else if (action == "paste")
                {
                    await Task.Delay(60, token);
                    keybd_event(VK_CONTROL, 0, 0, UIntPtr.Zero);
                    keybd_event(VK_V, 0, 0, UIntPtr.Zero);
                    keybd_event(VK_V, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
                    keybd_event(VK_CONTROL, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
                }
            }
            catch (Exception ex)
            {
                Emit(new { type = "error", source = "stdin", message = ex.Message });
            }
        }
    }
}
