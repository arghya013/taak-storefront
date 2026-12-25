# Every version that goes live has its own, higher number, and has been on release first.
$ErrorActionPreference = 'Stop'
git fetch --quiet --force --tags origin '+refs/heads/*:refs/remotes/origin/*'
if ($LASTEXITCODE) { throw 'The branches and tags could not be read.' }
$version = (Get-Content -Raw package.json | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "package.json has no version such as 1.2.0, but '$version'." }
$here = git rev-parse HEAD
$tagged = git rev-parse --quiet --verify "refs/tags/v$version^{commit}"
if ($tagged -eq $here) { Write-Host "Version $version is this commit."; exit 0 }
if ($tagged) { throw "Version $version was released before. Raise it on development first: npm version minor --no-git-tag-version" }
$newest = git tag -l 'v*' | Where-Object { $_ -match '^v\d+\.\d+\.\d+$' } | ForEach-Object { [version]$_.Substring(1) } | Sort-Object | Select-Object -Last 1
if ($newest -and [version]$version -lt $newest) { throw "Version $version is lower than $newest, which was released before." }
if ($env:BRANCH_NAME -eq 'main') {
    # A merge of release has the end of release as its second parent.
    $from = git rev-parse --quiet --verify 'HEAD^2'
    if ($from) { git merge-base --is-ancestor $from origin/release } else { git merge-base --is-ancestor HEAD origin/release }
    if ($LASTEXITCODE) { throw 'This change did not come through the release branch, so it is not released.' }
}
Write-Host "Version $version is new."
