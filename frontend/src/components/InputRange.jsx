export default function InputRange({ id, limits, className = '' }) {
  return (
    <p className={`whitespace-nowrap text-xs ${className}`} id={id} style={{ color: 'var(--text-secondary)' }}>
      {limits.min} to {limits.max}
    </p>
  );
}
