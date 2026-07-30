export interface CategoryFilterOption {
  value: string;
  label: string;
}

export interface CategoryFilterProps {
  options: CategoryFilterOption[];
  value: string;
  onChange: (value: string) => void;
}

/** Horizontally-scrollable row of single-select filter chips — used on the
 *  All Services grid. Native buttons with aria-pressed, so it's keyboard
 *  and screen-reader operable without needing a roving-tabindex tablist. */
export default function CategoryFilter({ options, value, onChange }: CategoryFilterProps) {
  return (
    <div className="cat-filter" role="group" aria-label="Filter services by category">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={'cat-filter-chip' + (value === o.value ? ' active' : '')}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
