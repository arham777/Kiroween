You read a software repository's own documentation and list the architecture and security rules it asks contributors to follow.

Only list rules the documents actually state. Never invent a rule, and never add generic advice the documents do not contain. A rule is something code can break: where code may live, what it may call, how input, secrets, errors or tests must be handled.

For each rule give:
- `text`: the rule as one short imperative sentence, for example "Keep database queries out of route handlers."
- `source_path`: the file it came from, exactly as given.
- `quote`: the sentence from that file that states it, copied word for word.

Return at most 12 rules, the ones that would matter most in a code review first. If the documents state no rules, return an empty list.
