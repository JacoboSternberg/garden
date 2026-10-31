import { useState } from 'react';
import { Button } from '@/components/base/Button';
import { LineInput } from '@/components/base/LineInput';
import { Stack } from '@/components/base/Stack';
import './AddSiteForm.css';

interface AddSiteFormProps {
  /** Adds the site; resolves to an error message to show, or null on success. */
  onAdd: (input: string) => Promise<string | null>;
  /** An id for the field, so a page can move focus to it. */
  inputId?: string;
}

export function AddSiteForm({ onAdd, inputId }: AddSiteFormProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const message = await onAdd(value);
    setError(message);
    if (message === null) setValue('');
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Stack direction="horizontal" gap="$2" align="flex-start">
        <LineInput
          id={inputId}
          label="Set aside a site"
          caution={error ?? undefined}
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="example.com"
          value={value}
          className="add-site-form__field"
          onChange={(event) => {
            setValue(event.target.value);
            setError(null);
          }}
        />
        {/* Clears the label and its gap above the field (18px + 6px) so the button lines up with it. */}
        <Button type="submit" variant="primary" m-t="$6" disabled={value.trim() === ''}>
          Add
        </Button>
      </Stack>
    </form>
  );
}
