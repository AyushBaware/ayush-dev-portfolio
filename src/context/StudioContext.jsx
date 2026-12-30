import { createContext, useContext, useState } from "react";

const StudioContext = createContext({
  lookAtCta: false,
  setLookAtCta: () => {},
  projectAccent: null,
  setProjectAccent: () => {},
  projectScrollProgress: 0,
  setProjectScrollProgress: () => {},
});

export function StudioProvider({ children }) {
  const [lookAtCta, setLookAtCta] = useState(false);
  const [projectAccent, setProjectAccent] = useState(null);
  const [projectScrollProgress, setProjectScrollProgress] = useState(0);

  return (
    <StudioContext.Provider
      value={{
        lookAtCta,
        setLookAtCta,
        projectAccent,
        setProjectAccent,
        projectScrollProgress,
        setProjectScrollProgress,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useStudio = () => useContext(StudioContext);
