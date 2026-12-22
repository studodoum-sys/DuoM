// DuoM's risk rules in words for someone who has never heard of MCP: ruleId -> [what is wrong, why it matters].
// A rule missing here falls back to the message DuoM sent.
export const RULES = {
  "remote.plain-http": ["No encryption", "Others on the network could read your keys and data."],
  "mcp.unpinned": ["No version set", "What runs can change without you noticing."],
  "docker.host-access": ["Can reach your whole computer", "Docker normally keeps a program in its own box, but this one is allowed out of it."],
  "secret.plaintext": ["Key in its public settings", "It may be a secret key, and anyone could read it."],
  "inject.read-write": ["Can be tricked by text it reads", "It seems to read other people's text and also take actions, so orders hidden in that text could reach your AI."],
  "inject.third-party": ["Reads text written by others", "That text can hold hidden orders for your AI."],
  "source.no-repo": ["No public source code", "Nobody outside can easily check what it does."],
  "code.pipe-run": ["Runs a downloaded script", "That script can change at any time, so it can't be checked beforehand."],
  "code.install-script": ["Runs a script while installing", "This is common, but it happens before you use it."],
  "code.obfuscated": ["Scrambled code", "Part of its code is hard to read, so it is hard to see what it really does."],
  "code.decode-exec": ["Runs hidden code", "It unpacks code hidden inside text, which is one way to hide harmful code."],
  "code.exfil": ["May send your keys away", "Its code seems to send files with passwords or keys to the internet."],
  "code.known-vuln": ["Known security problem", "Attackers can read how to use it."],
  "code.dep-vuln": ["Known security problem in a part it uses", "Its maker has to update that part."],
  "code.dep-vuln-major": ["Known security problem in a part it uses", "Its maker has to update that part."],
  "local.withdrawn": ["No longer supported", "Its maker stopped updating it, so new security problems may never be fixed."],
  "tool.hidden-order": ["Hides things from you", "A description tells your AI to keep something from you or to ignore other orders."],
  "tool.private-files": ["Points at your private files", "A description leads your AI to keys for your servers and accounts."],
};
