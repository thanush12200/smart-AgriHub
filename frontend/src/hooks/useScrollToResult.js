import { useEffect, useRef } from 'react';

// On a phone the result stands below the form, so go there when it arrives.
const useScrollToResult = (result) => {
  const place = useRef(null);
  useEffect(() => {
    if (result && place.current.getBoundingClientRect().top > window.innerHeight / 2) {
      place.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [result]);
  return place;
};

export default useScrollToResult;
