import { ChevronDown } from "lucide-react";

// Native <select> (phones keep their system picker) with our own chevron.
// `className` styles the select, `containerClassName` its wrapper. Don't pass a
// pr-* class: the right padding reserves the chevron's room. `inline` is for a
// borderless select inside an already padded control.
export default function Select({
  className = "",
  containerClassName = "",
  inline = false,
  children,
  ...props
}) {
  // A <span>, so the select can sit inside a <label>.
  return (
    <span className={`relative block ${containerClassName}`}>
      <select
        {...props}
        className={`peer block appearance-none truncate ${inline ? "pr-6" : "pr-10"} ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-gray-400 peer-disabled:opacity-50 ${
          inline ? "right-0" : "right-4"
        }`}
      />
    </span>
  );
}
