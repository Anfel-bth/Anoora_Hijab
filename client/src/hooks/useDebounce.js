import { useEffect, useState } from "react";

// Returns `value`, but only after it stopped changing for `delay` ms
function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // cancel if the value changes again
  }, [value, delay]);

  return debounced;
}

export default useDebounce;
