export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-brand text-white shadow-card">
        <svg aria-hidden viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor">
          <path
            d="M3 18a9 9 0 0 1 18 0M7 18v-4m3.3 4v-7m3.4 7v-6m3.3 6v-3"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="font-title text-2xl font-extrabold text-logo">Micropolia</span>
    </span>
  );
}
