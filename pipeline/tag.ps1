# Marks what goes live, for example v1.1.0. Git signs in with what is saved on this computer.
$ErrorActionPreference = 'Continue' # Git writes normal messages to the error channel. Exit codes are checked instead.
$tag = 'v' + (Get-Content -Raw package.json | ConvertFrom-Json).version
if (git rev-parse --quiet --verify "refs/tags/$tag") { Write-Host "$tag already exists."; exit 0 }
$env:GIT_TERMINAL_PROMPT = '0'; $env:GCM_INTERACTIVE = 'never'
git tag -a $tag -m "Taak $($tag.Substring(1))"
if ($LASTEXITCODE) { throw 'The tag could not be made.' }
git push --quiet origin "refs/tags/$tag"
if ($LASTEXITCODE) { git tag -d $tag | Out-Null; throw 'GitHub did not accept the tag.' }
Write-Host "$tag is on GitHub."
