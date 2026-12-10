import { Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SearchFormProps = {
  /** Page the GET form submits to (works without JavaScript). */
  action: string;
  id: string;
  label: string;
  placeholder?: string;
  defaultValue?: string;
  /** Other filters to keep when searching (e.g. the status tab). */
  hiddenFields?: Record<string, string | undefined>;
  /** Shown as "Clear" when a search is active. */
  clearHref?: string;
};

export function SearchForm({
  action,
  id,
  label,
  placeholder,
  defaultValue,
  hiddenFields = {},
  clearHref,
}: SearchFormProps) {
  return (
    <form
      action={action}
      method="get"
      role="search"
      className="flex w-full max-w-lg flex-wrap items-end gap-2"
    >
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500"
          />
          <Input
            id={id}
            type="search"
            name="q"
            defaultValue={defaultValue}
            placeholder={placeholder}
            className="pl-9"
          />
        </div>
      </div>
      {Object.entries(hiddenFields).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null,
      )}
      <Button type="submit" variant="secondary">
        Search
      </Button>
      {defaultValue && clearHref ? (
        <Link
          href={clearHref}
          className="px-2 py-2 text-sm font-medium text-brand-gold-dark underline underline-offset-2"
        >
          Clear
        </Link>
      ) : null}
    </form>
  );
}
