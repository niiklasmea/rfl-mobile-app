param([string]$ExportDirectory)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$rflRoot = Split-Path $PSScriptRoot -Parent
function Export-Resize([string]$Source, [string]$Destination, [int]$Width, [int]$Height, [System.Drawing.Rectangle]$Crop) {
    $rflInput = [System.Drawing.Bitmap]::new((Join-Path $rflRoot $Source))
    $rflOutput = [System.Drawing.Bitmap]::new($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $rflGraphics = [System.Drawing.Graphics]::FromImage($rflOutput)
    $rflAttributes = [System.Drawing.Imaging.ImageAttributes]::new()
    try {
        $rflGraphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
        $rflGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $rflGraphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        if ($Crop.Width -eq 0) { $Crop = [System.Drawing.Rectangle]::new(0,0,$rflInput.Width,$rflInput.Height) }
        # Mirror edge sampling so opaque square icons cannot acquire a transparent one-pixel rim.
        $rflAttributes.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
        $rflGraphics.DrawImage($rflInput,[System.Drawing.Rectangle]::new(0,0,$Width,$Height),$Crop.X,$Crop.Y,$Crop.Width,$Crop.Height,[System.Drawing.GraphicsUnit]::Pixel,$rflAttributes)
        $rflOutput.Save((Join-Path $rflRoot $Destination),[System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $rflAttributes.Dispose(); $rflGraphics.Dispose(); $rflOutput.Dispose(); $rflInput.Dispose() }
}
$rflWhole = [System.Drawing.Rectangle]::Empty
# Export the generated transparent master with its outer whitespace trimmed.
Export-Resize 'branding/rfl-master.png' 'assets/rfl-mark-20261210.png' 1200 286 ([System.Drawing.Rectangle]::new(68,130,2040,486))
Export-Resize 'branding/rfl-social.png' 'icons/rfl-20261210-192.png' 192 192 $rflWhole
Export-Resize 'branding/rfl-social.png' 'icons/rfl-20261210-512.png' 512 512 $rflWhole
Export-Resize 'branding/rfl-social.png' 'icons/rfl-20261210-apple.png' 180 180 $rflWhole
Export-Resize 'branding/rfl-maskable.png' 'icons/rfl-20261210-maskable.png' 512 512 $rflWhole
Export-Resize 'branding/rfl-social.png' 'desktop/assets/icon-256.png' 256 256 $rflWhole

# Windows ICO containing a standard PNG-compressed 256-pixel image.
$rflPng = [System.IO.File]::ReadAllBytes((Join-Path $rflRoot 'desktop/assets/icon-256.png'))
$rflStream = [System.IO.File]::Create((Join-Path $rflRoot 'desktop/assets/icon.ico'))
$rflWriter = [System.IO.BinaryWriter]::new($rflStream)
try {
    $rflWriter.Write([uint16]0); $rflWriter.Write([uint16]1); $rflWriter.Write([uint16]1)
    $rflWriter.Write([byte]0); $rflWriter.Write([byte]0); $rflWriter.Write([byte]0); $rflWriter.Write([byte]0)
    $rflWriter.Write([uint16]1); $rflWriter.Write([uint16]32)
    $rflWriter.Write([uint32]$rflPng.Length); $rflWriter.Write([uint32]22); $rflWriter.Write($rflPng)
} finally { $rflWriter.Dispose(); $rflStream.Dispose() }
if ($ExportDirectory) {
    $rflExport = [System.IO.Path]::GetFullPath($ExportDirectory)
    New-Item -ItemType Directory -Force -Path $rflExport | Out-Null
    Copy-Item -LiteralPath (Join-Path $rflRoot 'assets/rfl-mark-20261210.png') -Destination (Join-Path $rflExport 'RFL_LOGO.png')
    foreach ($rflEntry in @(@('branding/rfl-social.png','LOGO-SOCIAL.jpg'),@('branding/rfl-banner.png','BANNER-SOCIAL.jpg'))) {
        $rflImage = [System.Drawing.Bitmap]::new((Join-Path $rflRoot $rflEntry[0]))
        try { $rflImage.Save((Join-Path $rflExport $rflEntry[1]),[System.Drawing.Imaging.ImageFormat]::Jpeg) } finally { $rflImage.Dispose() }
    }
    Copy-Item -LiteralPath (Join-Path $rflRoot 'icons/rfl-20261210-512.png') -Destination (Join-Path $rflExport 'RFL-APP-ICON.png')
}
