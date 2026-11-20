import * as React from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { emitImportDone, writeHasClientData } from "@/lib/dashboard/store"

/*
  « Importer vos propres données RH » : port à l'identique de assets/import-flow.jsx.
  CSV/Excel → /api/import/mapping/suggest (Claude propose un mapping) → revue →
  /api/import/mapping/confirm → pipeline /api/upload → Make inchangé.
  Le mapping ne s'applique jamais en silence ; un champ requis non mappé bloque.
  Textes en anglais uniquement, comme aujourd'hui.
*/

type Field = { key: string; tier: string }
type MappingRow = {
  sourceColumn: string
  sampleValue?: unknown
  internalField: string | null
  status?: string
  confidence?: number
}
type FileMeta = { file_data: string; filename: string }
type Step = "pick" | "analyzing" | "review" | "confirming" | "done"

function readFileForImport(file: File): Promise<FileMeta> {
  const isExcel = /\.xlsx$|\.xls$/i.test(file.name)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("Could not read the file"))
    if (isExcel) {
      reader.onload = () => {
        const b64 = String(reader.result).split(",")[1] || ""
        resolve({ file_data: b64, filename: file.name })
      }
      reader.readAsDataURL(file)
    } else {
      reader.onload = () => resolve({ file_data: String(reader.result), filename: file.name })
      reader.readAsText(file)
    }
  })
}

async function postJSON(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

function readStoredClient() {
  try {
    return localStorage.getItem("stance-import-client") || ""
  } catch {
    return ""
  }
}

export function ImportFlow({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = React.useState<Step>("pick")
  const [error, setError] = React.useState<string | null>(null)
  const [client, setClient] = React.useState(readStoredClient)
  const [fileMeta, setFileMeta] = React.useState<FileMeta | null>(null)
  const [mapping, setMapping] = React.useState<MappingRow[]>([])
  const [missingRequired, setMissingRequired] = React.useState<string[]>([])
  const [rowCount, setRowCount] = React.useState(0)
  const [fields, setFields] = React.useState<Field[]>([])
  const fileInput = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    fetch("/api/import/fields")
      .then((r) => r.json())
      .then(setFields)
      .catch(() => setFields([]))
  }, [])

  async function handleAnalyze() {
    const file = fileInput.current && fileInput.current.files && fileInput.current.files[0]
    if (!file) {
      setError("Choose a CSV or Excel file first.")
      return
    }
    if (!client.trim()) {
      setError("Enter a client name — it lets Stance reuse this mapping on your next import.")
      return
    }

    setError(null)
    setStep("analyzing")
    try {
      const meta = await readFileForImport(file)
      setFileMeta(meta)
      try {
        localStorage.setItem("stance-import-client", client.trim())
      } catch {
        /* stockage indisponible */
      }

      const result = await postJSON("/api/import/mapping/suggest", { ...meta, client: client.trim() })
      setMapping(result.mapping)
      setMissingRequired(result.missingRequired)
      setRowCount(result.rowCount)
      setStep("review")
    } catch (err) {
      setError((err as Error).message)
      setStep("pick")
    }
  }

  function updateMapping(index: number, internalField: string | null) {
    setMapping((prev) => {
      const next = prev.map((r, i) => (i === index ? { ...r, internalField } : r))
      setMissingRequired(
        fields.filter((f) => f.tier === "required").map((f) => f.key).filter((k) => !next.some((r) => r.internalField === k))
      )
      return next
    })
  }

  async function handleConfirm() {
    if (missingRequired.length) {
      setError("Resolve every required field before importing.")
      return
    }
    setError(null)
    setStep("confirming")
    try {
      const payload = {
        ...fileMeta,
        client: client.trim(),
        mapping: mapping.map(({ sourceColumn, internalField }) => ({ sourceColumn, internalField })),
      }
      await postJSON("/api/import/mapping/confirm", payload)
      writeHasClientData()
      emitImportDone()
      setStep("done")
    } catch (err) {
      setError((err as Error).message)
      setStep("review")
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import your own HR data</DialogTitle>
          <DialogDescription className="sr-only">CSV or Excel import with column mapping review.</DialogDescription>
        </DialogHeader>

        {error && (
          <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {step === "pick" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="imp-client">Client name</Label>
              <Input id="imp-client" value={client} onChange={(e) => setClient(e.target.value)} placeholder="e.g. Acme Corp" />
              <p className="text-xs text-muted-foreground">
                Used to remember this client's column mapping across future imports — not a login, just a label.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="imp-file">CSV or Excel file</Label>
              <Input id="imp-file" ref={fileInput} type="file" accept=".csv,.xlsx,.xls" />
            </div>
            <Button className="self-start" onClick={handleAnalyze}>
              Analyze columns
            </Button>
          </div>
        )}

        {step === "analyzing" && (
          <p role="status" className="text-sm text-muted-foreground">
            Reading the file and proposing a mapping…
          </p>
        )}

        {step === "review" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              <span className="tabular-nums">{rowCount}</span> rows detected. Review the mapping below before anything is
              imported — nothing is applied silently.
            </p>

            {missingRequired.length > 0 && (
              <p className="rounded-md border px-3 py-2 text-sm">
                <span className="font-medium">Required fields not mapped:</span> {missingRequired.join(", ")} — pick a column for
                each, or the import stays blocked.
              </p>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Detected column</TableHead>
                  <TableHead>Example</TableHead>
                  <TableHead>Maps to</TableHead>
                  <TableHead className="text-right">Confidence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mapping.map((row, i) => (
                  <TableRow key={row.sourceColumn} data-state={!row.internalField ? "selected" : undefined}>
                    <TableCell className="font-medium">{row.sourceColumn}</TableCell>
                    <TableCell className="max-w-40 truncate text-muted-foreground">{String(row.sampleValue || "—")}</TableCell>
                    <TableCell>
                      <NativeSelect
                        aria-label={"Maps to — " + row.sourceColumn}
                        value={row.internalField || ""}
                        onChange={(e) => updateMapping(i, e.target.value || null)}
                      >
                        <NativeSelectOption value="">— Don't import this column —</NativeSelectOption>
                        {fields.map((f) => (
                          <NativeSelectOption key={f.key} value={f.key}>
                            {f.key} ({f.tier})
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {row.status === "Reused" ? "Saved mapping" : row.confidence ? row.confidence + "%" : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <Button className="self-start" disabled={missingRequired.length > 0} onClick={handleConfirm}>
              Confirm &amp; import {rowCount} rows
            </Button>
          </div>
        )}

        {step === "confirming" && (
          <p role="status" className="text-sm text-muted-foreground">
            Importing…
          </p>
        )}

        {step === "done" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">Your data has been sent for processing. It will appear in Sentinelle within a few minutes.</p>
            <Button className="self-start" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
