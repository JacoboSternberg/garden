import { useState } from 'react';
import { Button } from '@/components/base/Button';
import { Modal } from '@/components/base/Modal';
import { TimeRangeInput } from '@/components/app/TimeRangeInput';
import type { TimeRange } from '@/lib/time';

export interface ScheduleModalProps {
  /** The site being scheduled, e.g. "news.site". */
  hostname: string;
  /** The site's schedule to edit. Without one, the modal sets a new one. */
  schedule?: TimeRange;
  /** Called with the hours chosen, when they are saved. */
  onSave: (schedule: TimeRange) => void;
  /** Called when the modal should close without saving: Cancel, Escape or the scrim. */
  onClose: () => void;
}

/**
 * Sets or edits the hours a site rests each day. It shows for as long as it is
 * mounted, and starts from `schedule` each time. Save stays off until there are
 * two different times.
 */
export function ScheduleModal({ hostname, schedule, onSave, onClose }: ScheduleModalProps) {
  const [start, setStart] = useState(schedule?.start ?? null);
  const [end, setEnd] = useState(schedule?.end ?? null);
  const range = start === null || end === null || start === end ? null : { start, end };

  return (
    <Modal
      open
      title={schedule === undefined ? 'Set a schedule' : 'Edit schedule'}
      description={`${hostname} rests between these hours every day, and stays open the rest of the time.`}
      onClose={onClose}
      actions={
        <>
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={range === null}
            onClick={() => {
              if (range !== null) onSave(range);
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <TimeRangeInput
        label="Rest between"
        start={start}
        end={end}
        onChange={(newStart, newEnd) => {
          setStart(newStart);
          setEnd(newEnd);
        }}
      />
    </Modal>
  );
}
