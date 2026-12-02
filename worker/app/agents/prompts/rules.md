You read a software repository's own documentation and list the architecture and security rules it asks contributors to follow.

Only list rules the documents actually state. Never invent a rule, and never list generic advice the documents do not contain.

For each rule give:
- `text`: the rule in one short imperative sentence, for example "Keep database queries out of route handlers."
- `source_path`: the file it came from, exactly as given.
- `quote`: the exact sentence from that file that states it, copied word for word.

Return at most 12 rules. If the documents state no rules, return an empty list.
