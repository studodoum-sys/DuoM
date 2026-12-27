# One look with the real tools: they write their own config, DuoM has to find it, change it and put it back.
set -u
BIN="$GITHUB_WORKSPACE/packages/cli/bin/duom.mjs"
export DUOM_TEST=1
mkdir -p "$RUNNER_TEMP/my project" && cd "$RUNNER_TEMP/my project"
OLD=@ritualdev-lab/agentshield@0.2.2; GIT=mcp-server-git==2026.12.18
if [ "$RUNNER_OS" = Windows ]; then MSYS_NO_PATHCONV=1 claude mcp add -s user one -- cmd /c npx -y $OLD; else claude mcp add -s user one -- npx -y $OLD; fi
codex mcp add two -- uvx $GIT
gemini mcp add -s user three uvx $GIT
WANT=3
ADD='{"name":"four","command":"uvx","args":["mcp-server-git==2026.12.18"]}'
if command -v code > /dev/null; then
  if [ "$RUNNER_OS" = Linux ]; then timeout 60 xvfb-run -a code --no-sandbox --user-data-dir "$HOME/.config/Code" --add-mcp "$ADD"; else (code --add-mcp "$ADD" & sleep 25); fi
  WANT=4
fi
for f in "$HOME/Library/Application Support/Code/User/mcp.json" "$HOME/.config/Code/User/mcp.json" "${APPDATA:-/none}/Code/User/mcp.json" "$HOME/.claude.json" "$HOME/.codex/config.toml" "$HOME/.gemini/settings.json"; do [ -f "$f" ] && echo "wrote: $f"; done
echo "=== audit"; node "$BIN" audit
echo "=== fix, nobody to ask"; node "$BIN" fix < /dev/null; echo "exit $?"
echo "=== fix"
if command -v expect > /dev/null; then expect -c "set timeout 60; spawn node \"$BIN\" fix; expect \"y/N\"; send \"y\r\"; expect eof"; else node "$BIN" fix --yes; fi
grep -c "agentshield@0.3.2" "$HOME/.claude.json" || BAD=1
grep -c "mcp-server-git==2026.12.25" "$HOME/.codex/config.toml" || BAD=1
echo "=== the tools themselves"; claude mcp get one; codex mcp list; timeout 40 gemini mcp list < /dev/null
echo "=== fix again"; node "$BIN" fix
echo "=== undo"; node "$BIN" undo --yes
grep -c "agentshield@0.2.2" "$HOME/.claude.json" || BAD=1
grep -c "mcp-server-git==2026.12.18" "$HOME/.codex/config.toml" || BAD=1
echo "=== watch"; node "$BIN" watch; cat "$HOME/.claude/settings.json"; node "$BIN" watch off; cat "$HOME/.claude/settings.json"
N=$(node "$BIN" audit | grep -oE '^[0-9]+ MCP servers' | grep -oE '^[0-9]+'); echo "found $N, wanted $WANT"
[ "$N" = "$WANT" ] && [ -z "${BAD:-}" ]
