# Deletes images in public/ that nothing in the project uses anymore.
# Run it from the project folder (next to package.json). Each file is checked first:
# if its name still appears in src/ or index.html, it is kept and reported.
$files = @(
  "public/TrainingOpportunities-0.jpg",
  "public/TrainingOpportunities-1.jpg",
  "public/TrainingOpportunities-2.jpg",
  "public/TrainingOpportunities-0.webp",
  "public/TrainingOpportunities-1.webp",
  "public/TrainingOpportunities-2.webp",
  "public/training-map.png",
  "public/university.jpeg",
  "public/training-company.png",
  "public/icons.svg",
  "public/تقرير أداء الطلاب الفصلي.pdf"
)
if (-not (Test-Path "package.json")) { Write-Host "Run this from the project folder (where package.json is)." -ForegroundColor Red; exit 1 }
$sources = @(Get-ChildItem -Path src -Recurse -File -Include *.js,*.jsx,*.css) + @(Get-Item index.html -ErrorAction SilentlyContinue)
foreach ($f in $files) {
  if (-not (Test-Path -LiteralPath $f)) { continue }
  $name = Split-Path $f -Leaf
  $hit = $sources | Select-String -SimpleMatch -Pattern $name -List | Select-Object -First 1
  if ($hit) { Write-Host "KEPT (still used in $($hit.Path)): $name" -ForegroundColor Yellow; continue }
  Remove-Item -LiteralPath $f
  Write-Host "deleted: $name" -ForegroundColor Green
}
