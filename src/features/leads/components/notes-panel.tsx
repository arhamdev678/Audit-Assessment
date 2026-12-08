"use client";

import { MessageSquare } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { createNoteSchema } from "@/features/leads/leads.schema";
import type { LeadNoteView } from "@/features/leads/leads.types";
import { apiRequest } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";

type NotesPanelProps = { leadId: string; initialNotes: LeadNoteView[] };

/** Internal notes list (newest first) with an add form that keeps the text if saving fails. */
export function NotesPanel({ leadId, initialNotes }: NotesPanelProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setStatus("");
    const parsed = createNoteSchema.safeParse({ body });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Write a note first.");
      return;
    }
    setError(null);
    setIsSaving(true);
    const response = await apiRequest<LeadNoteView>(`/api/admin/leads/${leadId}/notes`, {
      method: "POST",
      body: parsed.data,
    });
    setIsSaving(false);
    if (!response.ok) {
      setError(`${response.error.message} Your note is still here.`);
      return;
    }
    setNotes((current) => [response.data, ...current]);
    setBody("");
    setStatus("Note added.");
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <Field id="lead-note" label="Add a note" error={error} hint="Visible to your team only.">
          {(control) => (
            <Textarea
              {...control}
              rows={3}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="e.g. Called, interested in a speed fix before their launch."
            />
          )}
        </Field>
        <div className="flex items-center gap-3">
          <Button type="submit" isLoading={isSaving}>
            {isSaving ? "Saving…" : "Add note"}
          </Button>
          <p aria-live="polite" className="text-sm font-medium text-emerald-700">
            {status}
          </p>
        </div>
      </form>

      {notes.length === 0 ? (
        <EmptyState
          as="h3"
          icon={<MessageSquare className="size-6" />}
          title="No notes yet"
          description="Add the first note to keep your team up to date on this lead."
        />
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-600">
                <span className="font-medium text-slate-800">
                  {note.author?.name ?? "Former team member"}
                </span>
                {" · "}
                <time dateTime={note.createdAt}>{formatDateTime(note.createdAt)}</time>
              </p>
              <p className="mt-1 text-sm whitespace-pre-line text-slate-800">{note.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
