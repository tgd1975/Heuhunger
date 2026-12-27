#!/usr/bin/env bash
# Legt einen fertigen Build in den Zweig gh-pages.
# Aufruf: ausliefern.sh <Ordner> <wurzel|vorschau> <Commit-Text>
#   wurzel    ersetzt alles außer vorschau/ und CNAME
#   vorschau  ersetzt nur vorschau/
# Läuft im ausgecheckten Repo. War jemand schneller, wird neu geholt und noch einmal aufgesetzt.
set -euo pipefail

quelle=$(realpath "$1")
ziel=$2
text=$3
zweig=gh-pages
versuche=5

[ -f "$quelle/index.html" ] || { echo "Kein index.html in $1" >&2; exit 1; }
[ ! -e "$quelle/vorschau" ] || { echo "Der Build darf keinen Ordner vorschau enthalten" >&2; exit 1; }
[ "$ziel" = wurzel ] || [ "$ziel" = vorschau ] || { echo "Ziel muss wurzel oder vorschau sein" >&2; exit 1; }

export GIT_AUTHOR_NAME="github-actions[bot]" GIT_COMMITTER_NAME="github-actions[bot]"
export GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"
export GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL

arbeit=$(mktemp -d)
trap 'git worktree remove --force "$arbeit/baum" 2>/dev/null || true; rm -rf "$arbeit"' EXIT

for ((i = 1; i <= versuche; i++)); do
  git worktree remove --force "$arbeit/baum" 2>/dev/null || true
  if [ -n "$(git ls-remote origin "refs/heads/$zweig")" ]; then
    git fetch --quiet --no-tags --depth=1 origin "refs/heads/$zweig"
    basis=$(git rev-parse FETCH_HEAD)
  else
    basis=$(git commit-tree "$(git hash-object -t tree /dev/null)" -m "Zweig $zweig angelegt")
  fi
  git worktree add --quiet --detach "$arbeit/baum" "$basis"

  if [ "$ziel" = wurzel ]; then
    find "$arbeit/baum" -mindepth 1 -maxdepth 1 ! -name .git ! -name vorschau ! -name CNAME -exec rm -rf {} +
    cp -R "$quelle/." "$arbeit/baum/"
  else
    rm -rf "$arbeit/baum/vorschau"
    mkdir "$arbeit/baum/vorschau"
    cp -R "$quelle/." "$arbeit/baum/vorschau/"
  fi
  touch "$arbeit/baum/.nojekyll"

  git -C "$arbeit/baum" add --all --force
  if git -C "$arbeit/baum" diff --cached --quiet; then
    echo "$zweig ist schon auf diesem Stand"
    exit 0
  fi
  git -C "$arbeit/baum" commit --quiet -m "$text"
  if git push --quiet origin "$(git -C "$arbeit/baum" rev-parse HEAD):refs/heads/$zweig"; then
    echo "Ausgeliefert nach $zweig ($ziel)"
    exit 0
  fi
  echo "Versuch $i von $versuche abgewiesen, hole neu"
  sleep $((i * 2))
done
echo "Auslieferung nach $versuche Versuchen aufgegeben" >&2
exit 1
