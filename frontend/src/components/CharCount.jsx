// Shows "7400 / 8000" once a text uses over 90% of its limit.
function CharCount({ text, max, className = "" }) {
  if (text.length <= max * 0.9) return null;
  return (
    <span className={`type-caption text-faint ${className}`}>
      {text.length} / {max}
    </span>
  );
}

export default CharCount;
