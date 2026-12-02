import { describe, expect, it } from 'vitest'
import { parseDiff } from './diff'

const SAMPLE = `diff --git a/app/users.py b/app/users.py
index 1..2 100644
--- a/app/users.py
+++ b/app/users.py
@@ -40,4 +40,3 @@ def get_user():
 @router.get("/users/{user_id}")
-    result = db.execute(f"SELECT {user_id}")
-    return result
+    return await user_service.get_by_id(user_id)
${' '}
`

describe('parseDiff', () => {
  it('numbers old and new lines from the hunk header', () => {
    const rows = parseDiff(SAMPLE)
    expect(rows.map((r) => r.kind)).toEqual(['ctx', 'del', 'del', 'add', 'ctx'])
    expect(rows[0]).toMatchObject({ oldLine: 40, newLine: 40 })
    expect(rows[1]).toMatchObject({ oldLine: 41, newLine: null })
    expect(rows[3]).toMatchObject({ oldLine: null, newLine: 41 })
    expect(rows[4]).toMatchObject({ oldLine: 43, newLine: 42 })
  })

  it('ignores file headers outside a hunk', () => {
    expect(parseDiff('--- a/x\n+++ b/x\n')).toEqual([])
  })
})
