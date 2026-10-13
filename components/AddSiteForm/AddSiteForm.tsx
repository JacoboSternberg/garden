import { useId, useState } from 'react';

interface AddSiteFormProps {
  /** Adds the site; resolves to an error message to show, or null on success. */
  onAdd: (input: string) => Promise<string | null>;
}

export function AddSiteForm({ onAdd }: AddSiteFormProps) {
  const inputId = useId();
  const errorId = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const message = await onAdd(value);
    setError(message);
    if (message === null) setValue('');
  }

  return (
    <form
      className="add-site"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label htmlFor={inputId}>Set aside a site</label>
      <div className="add-site-row">
        <input
          id={inputId}
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="example.com"
          value={value}
          aria-invalid={error !== null}
          aria-describedby={error === null ? undefined : errorId}
          onChange={(event) => {
            setValue(event.target.value);
            setError(null);
          }}
        />
        <button type="submit" disabled={value.trim() === ''}>
          Add
        </button>
      </div>
      {error !== null && (
        <p id={errorId} className="add-site-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
