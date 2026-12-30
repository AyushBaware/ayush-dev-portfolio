import { createContext, useContext, useRef, useState } from "react";

const StudioContext = createContext({
  lookAtCta: false,
  setLookAtCta: () => {},
  projectAccent: null,
  setProjectAccent: () => {},
  projectScrollRef: { current: 0 },
});

export function StudioProvider({ children }) {
  const [lookAtCta, setLookAtCta] = useState(false);
  const [projectAccent, setProjectAccent] = useState(null);
  // Mutable ref avoids re-rendering the entire layout on every scroll pixel.
  const projectScrollRef = useRef(0);

  return (
    <StudioContext.Provider
      value={{
        lookAtCta,
        setLookAtCta,
        projectAccent,
        setProjectAccent,
        projectScrollRef,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useStudio = () => useContext(StudioContext);
