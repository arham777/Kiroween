import { NewRunForm } from '@/features/runs/new-run-form'

export default function NewRunPage() {
  return (
    <main className="sheet">
      <div className="title-row">
        <div>
          <h1>New run</h1>
          <p className="finding">
            Guardian scans one branch, fixes what it can and opens a pull request. It never pushes
            to your branch or merges anything.
          </p>
        </div>
      </div>
      <NewRunForm />
    </main>
  )
}
