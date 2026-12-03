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

const TEST_FILE = `diff --git a/tests/test_users.py b/tests/test_users.py
--- a/tests/test_users.py
+++ b/tests/test_users.py
@@ -7,1 +7,2 @@
 def test_get_user():
+    assert True
`

describe('parseDiff', () => {
  it('numbers old and new lines from the hunk header', () => {
    const [file, ...rows] = parseDiff(SAMPLE)
    expect(file).toEqual({ kind: 'file', oldLine: null, newLine: null, code: 'app/users.py' })
    expect(rows.map((r) => r.kind)).toEqual(['ctx', 'del', 'del', 'add', 'ctx'])
    expect(rows[0]).toMatchObject({ oldLine: 40, newLine: 40 })
    expect(rows[1]).toMatchObject({ oldLine: 41, newLine: null })
    expect(rows[3]).toMatchObject({ oldLine: null, newLine: 41 })
    expect(rows[4]).toMatchObject({ oldLine: 43, newLine: 42 })
  })

  it('names each file a patch touches, in order', () => {
    const rows = parseDiff(SAMPLE + TEST_FILE)
    expect(rows.filter((r) => r.kind === 'file').map((r) => r.code)).toEqual([
      'app/users.py',
      'tests/test_users.py',
    ])
    expect(rows.at(-1)).toMatchObject({ kind: 'add', newLine: 8 })
  })

  it('ignores file headers outside a hunk', () => {
    expect(parseDiff('--- a/x\n+++ b/x\n')).toEqual([])
  })
})
