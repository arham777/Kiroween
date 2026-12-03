import type { DiffRow } from './diff'

const SIGN = { add: '+', del: '−', ctx: '' } as const

/** A unified diff as a table: a file row names each file, then its numbered lines. */
export function DiffTable({ rows, label }: { rows: DiffRow[]; label: string }) {
  return (
    <div className="diff">
      <table aria-label={label}>
        <tbody>
          {rows.map((row, index) =>
            row.kind === 'file' ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are static for a given attempt
              <tr className="file" key={index}>
                <th scope="rowgroup" colSpan={4}>
                  {row.code}
                </th>
              </tr>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are static for a given attempt
              <tr className={row.kind} key={index}>
                <td className="ln">{row.oldLine ?? ''}</td>
                <td className="ln">{row.newLine ?? ''}</td>
                <td className="sign">{SIGN[row.kind]}</td>
                <td className="code-cell">{row.code}</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  )
}
