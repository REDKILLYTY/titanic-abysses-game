param(
  [Parameter(Mandatory = $true)][string]$SourcePath,
  [string]$OutputPath
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($OutputPath)) { $OutputPath = Join-Path $PSScriptRoot 'carpathia-side.png' }
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class CarpathiaCutout {
    static int Channel(byte[] data, int i) { return data[i]; }

    static bool IsBackdrop(byte[] pixels, int offset, int blue, int green, int red) {
        int db = pixels[offset] - blue;
        int dg = pixels[offset + 1] - green;
        int dr = pixels[offset + 2] - red;
        return db * db + dg * dg + dr * dr <= 30 * 30 &&
               pixels[offset] > 145 && pixels[offset + 1] > 145 && pixels[offset + 2] > 145;
    }

    static void Enqueue(int index, byte[] pixels, byte[] visited, int[] queue,
                        ref int tail, int blue, int green, int red) {
        if (visited[index] != 0 || !IsBackdrop(pixels, index * 4, blue, green, red)) return;
        visited[index] = 1;
        queue[tail++] = index;
    }

    public static void Run(string sourcePath, string outputPath) {
        using (Bitmap source = new Bitmap(sourcePath)) {
            int cropTop = 45;
            int width = source.Width;
            int height = Math.Min(585, source.Height - cropTop);
            using (Bitmap cutout = source.Clone(new Rectangle(0, cropTop, width, height), PixelFormat.Format32bppArgb)) {
                Rectangle rect = new Rectangle(0, 0, width, height);
                BitmapData bits = cutout.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                try {
                    int rowBytes = width * 4;
                    byte[] pixels = new byte[rowBytes * height];
                    for (int y = 0; y < height; y++) {
                        IntPtr row = IntPtr.Add(bits.Scan0, y * bits.Stride);
                        Marshal.Copy(row, pixels, y * rowBytes, rowBytes);
                    }

                    int[] corners = { 0, (width - 1) * 4, (height - 1) * rowBytes, (height - 1) * rowBytes + (width - 1) * 4 };
                    int blue = 0, green = 0, red = 0;
                    foreach (int i in corners) { blue += pixels[i]; green += pixels[i + 1]; red += pixels[i + 2]; }
                    blue /= corners.Length; green /= corners.Length; red /= corners.Length;

                    int count = width * height;
                    byte[] visited = new byte[count];
                    int[] queue = new int[count];
                    int head = 0, tail = 0;
                    for (int x = 0; x < width; x++) {
                        Enqueue(x, pixels, visited, queue, ref tail, blue, green, red);
                        Enqueue((height - 1) * width + x, pixels, visited, queue, ref tail, blue, green, red);
                    }
                    for (int y = 1; y < height - 1; y++) {
                        Enqueue(y * width, pixels, visited, queue, ref tail, blue, green, red);
                        Enqueue(y * width + width - 1, pixels, visited, queue, ref tail, blue, green, red);
                    }

                    while (head < tail) {
                        int p = queue[head++];
                        int x = p % width, y = p / width;
                        if (x > 0) Enqueue(p - 1, pixels, visited, queue, ref tail, blue, green, red);
                        if (x + 1 < width) Enqueue(p + 1, pixels, visited, queue, ref tail, blue, green, red);
                        if (y > 0) Enqueue(p - width, pixels, visited, queue, ref tail, blue, green, red);
                        if (y + 1 < height) Enqueue(p + width, pixels, visited, queue, ref tail, blue, green, red);
                    }

                    for (int i = 0; i < count; i++) {
                        int o = i * 4;
                        double db = pixels[o] - blue, dg = pixels[o + 1] - green, dr = pixels[o + 2] - red;
                        double distance = Math.Sqrt(db * db + dg * dg + dr * dr);
                        if (visited[i] == 0) {
                            if (distance <= 8) pixels[o + 3] = 0;
                            continue;
                        }
                        int alpha = (int)Math.Max(0, Math.Min(255, (distance - 6) * 255 / 28));
                        pixels[o + 3] = (byte)alpha;
                    }

                    for (int y = 0; y < height; y++) {
                        IntPtr row = IntPtr.Add(bits.Scan0, y * bits.Stride);
                        Marshal.Copy(pixels, y * rowBytes, row, rowBytes);
                    }
                } finally {
                    cutout.UnlockBits(bits);
                }
                cutout.Save(outputPath, ImageFormat.Png);
            }
        }
    }
}
'@

[CarpathiaCutout]::Run((Resolve-Path $SourcePath).Path, $OutputPath)
Get-Item $OutputPath | Select-Object FullName, Length
