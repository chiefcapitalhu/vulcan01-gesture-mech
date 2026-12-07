import { FORM_META, FORM_ORDER } from '@/lib/vulcan';
import type { Form } from '@/lib/vulcan';

interface FormDockProps {
  currentForm: Form;
  targetForm: Form | null;
  onSelect: (form: Form) => void;
}

export default function FormDock({ currentForm, targetForm, onSelect }: FormDockProps) {
  return (
    <nav className="form-dock" aria-label="形态切换">
      {FORM_ORDER.map((form, index) => {
        const meta = FORM_META[form];
        const active = currentForm === form;
        const pending = targetForm === form;
        return (
          <button
            key={form}
            type="button"
            className="form-button"
            data-active={active}
            data-pending={pending}
            onClick={() => onSelect(form)}
            aria-pressed={active}
          >
            <span className="form-index">0{index + 1}</span>
            <span className="form-copy">
              <strong>{meta.label}</strong>
              <small>{form} / {meta.gestureCode}</small>
            </span>
            <kbd>{index + 1}</kbd>
          </button>
        );
      })}
    </nav>
  );
}
